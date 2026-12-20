"""Windows entry point. No credentials or local data are bundled."""
import getpass
import os
from pathlib import Path
import sys
import threading
import time
import webbrowser

import uvicorn
from dotenv import load_dotenv


def main():
    checking = "--check" in sys.argv
    home = Path(os.environ["LOCALAPPDATA"]) / "ResearchAI"
    home.mkdir(parents=True, exist_ok=True)
    os.chdir(home)
    os.environ["RESEARCHAI_DATA"] = str(home / ("smoke-test" if checking else "data"))
    if checking:
        os.environ["GEMINI_API_KEY"] = "offline"
    else:
        load_dotenv(home / ".env")
        print("ResearchAI | Local workspace")
        print("Data folder:", home)
        if not os.getenv("GEMINI_API_KEY"):
            key = getpass.getpass("Gemini API key (hidden, session only): ").strip()
            if not key:
                raise ValueError("A Gemini key is required.")
            os.environ["GEMINI_API_KEY"] = key
        if not os.getenv("LLM_MODEL"):
            model = input("Gemini model ID available on your account: ").strip()
            if not model:
                raise ValueError("A model ID is required.")
            os.environ["LLM_MODEL"] = model

    from backend.app.main import app
    if checking:
        from fastapi.testclient import TestClient
        from backend.app.evaluation.dataset_loader import load_evaluation_dataset
        from ddgs import DDGS
        DDGS(timeout=12)
        with TestClient(app) as client:
            assert client.get("/health").status_code == 200
            assert client.get("/runs").status_code == 200
            assert client.get("/workspace").status_code == 200
            assert load_evaluation_dataset()
        print("Windows smoke test passed")
        return

    server = uvicorn.Server(uvicorn.Config(
        app, host="127.0.0.1", port=8055, loop="asyncio", http="h11", ws="none"
    ))

    def launch():
        while not server.started:
            time.sleep(0.15)
        url = "http://127.0.0.1:8055/workspace"
        print("Open", url, "| Press Ctrl+C here to stop.")
        webbrowser.open(url)

    threading.Thread(target=launch, daemon=True).start()
    server.run()


if __name__ == "__main__":
    import multiprocessing
    multiprocessing.freeze_support()
    try:
        main()
    except (Exception, SystemExit) as error:
        if "--check" in sys.argv:
            raise
        print("Unable to start ResearchAI. Check the model, key and port 8055.", type(error).__name__)
        input("Press Enter to close.")
        sys.exit(1)
