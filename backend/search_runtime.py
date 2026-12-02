"""External search resources; models load only when first used."""
import json
import os
import numpy as np
from dotenv import load_dotenv

MODEL_ID = "jinaai/jina-embeddings-v2-base-en"
_model = None
_nlp = None

def get_model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        # ALiBi bias is sized from max_position_embeddings (8192 -> 3.2 GB alloc); shrink for small hosts
        _model = SentenceTransformer(
            MODEL_ID,
            trust_remote_code=True,
            config_kwargs={"max_position_embeddings": 512},
        )
        _model.max_seq_length = 256
    return _model

def nlp(text):
    global _nlp
    if _nlp is None:
        import spacy
        _nlp = spacy.load("en_core_web_sm")
    return _nlp(text)

def embed(text: str):
    try:
        vec = np.asarray(get_model().encode(text[:8000]), dtype=float)
        if vec.shape != (768,) or not np.isfinite(vec).all() or np.linalg.norm(vec) < 1e-9:
            raise ValueError("Invalid search embedding")
        return vec
    except Exception as exc:
        raise RuntimeError("Search embedding unavailable") from exc


load_dotenv()
ASTRA_TOKEN = os.getenv("ASTRA_DB_APPLICATION_TOKEN")
ASTRA_ENDPOINT = os.getenv("ASTRA_DB_API_ENDPOINT")
db = None
collection = None
if ASTRA_TOKEN and ASTRA_ENDPOINT:
    from astrapy import DataAPIClient
    client = DataAPIClient(ASTRA_TOKEN)
    db = client.get_database_by_api_endpoint(ASTRA_ENDPOINT)
    collection = db.get_collection("movies")

PEOPLE_INDEX_PATH = os.path.join(os.path.dirname(__file__), "people_index.json")
try:
    with open(PEOPLE_INDEX_PATH, encoding="utf-8") as f:
        PEOPLE_SET = set(json.load(f))
except (OSError, ValueError):
    PEOPLE_SET = set()


_hnsw_index = None

def get_hnsw_index():
    """Lazily initialize in-memory HNSW index for local ANN queries."""
    global _hnsw_index
    if _hnsw_index is None:
        from engine.hnsw import HNSWIndex
        _hnsw_index = HNSWIndex(dim=768, m=16, ef_construction=64, ef_search=32)
    return _hnsw_index
