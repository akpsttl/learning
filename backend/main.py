"""FastAPI application exposing the /api/items CRUD API."""

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List

from backend import models, schemas
from backend.database import get_db

app = FastAPI(title="Full-Stack CRUD API")

# CORS: allow the local frontend dev server AND `null` (file:// opens in the browser).
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "null",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/api/items", response_model=List[schemas.ItemResponse])
def list_items(db: Session = Depends(get_db)):
    """Return all items."""
    return db.query(models.Item).order_by(models.Item.id).all()


@app.post("/api/items", response_model=schemas.ItemResponse, status_code=201)
def create_item(payload: schemas.ItemCreate, db: Session = Depends(get_db)):
    """Create a new item. Returns the created item with 201."""
    item = models.Item(
        title=payload.title,
        description=payload.description,
        is_completed=False,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.get("/api/items/{item_id}", response_model=schemas.ItemResponse)
def get_item(item_id: int, db: Session = Depends(get_db)):
    """Return a single item by id, or 404."""
    item = db.get(models.Item, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@app.put("/api/items/{item_id}", response_model=schemas.ItemResponse)
def update_item(item_id: int, payload: schemas.ItemUpdate, db: Session = Depends(get_db)):
    """Partially update an item. Only provided fields are changed."""
    item = db.get(models.Item, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    db.commit()
    db.refresh(item)
    return item


@app.delete("/api/items/{item_id}")
def delete_item(item_id: int, db: Session = Depends(get_db)):
    """Delete an item by id, or 404."""
    item = db.get(models.Item, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")

    db.delete(item)
    db.commit()
    return {"message": "Deleted"}
