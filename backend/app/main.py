from fastapi import FastAPI


app = FastAPI(
    title="kotova",
    description="Smart shift filling assistant",
    version="0.1.0"
)


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "application": "kotova",
        "version": "0.1.0"
    }