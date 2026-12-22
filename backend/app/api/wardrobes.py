from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.wardrobe import Wardrobe
from app.schemas.wardrobe import (
    WardrobeCreate,
    WardrobeUpdate,
    WardrobeResponse,
)

router = APIRouter(
    prefix="/api/wardrobes",
    tags=["Wardrobes"]
)

MAX_WARDROBES = 10


# CREATE WARDROBE
@router.post(
    "/",
    response_model=WardrobeResponse,
    status_code=status.HTTP_201_CREATED
)
def create_wardrobe(
    wardrobe_data: WardrobeCreate,
    db: Session = Depends(get_db)
):
    wardrobe_count = db.scalar(
        select(func.count()).select_from(Wardrobe)
    )

    if wardrobe_count >= MAX_WARDROBES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Maximum limit of 10 wardrobes reached."
        )

    wardrobe = Wardrobe(**wardrobe_data.model_dump())

    db.add(wardrobe)
    db.commit()
    db.refresh(wardrobe)

    return wardrobe


# GET ALL WARDROBES
@router.get("/", response_model=list[WardrobeResponse])
def get_wardrobes(db: Session = Depends(get_db)):
    statement = select(Wardrobe).order_by(Wardrobe.created_at.desc())
    return db.scalars(statement).all()


# GET SINGLE WARDROBE
@router.get("/{wardrobe_id}", response_model=WardrobeResponse)
def get_wardrobe(
    wardrobe_id: UUID,
    db: Session = Depends(get_db)
):
    wardrobe = db.get(Wardrobe, wardrobe_id)

    if not wardrobe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wardrobe not found."
        )

    return wardrobe


# UPDATE WARDROBE
@router.put("/{wardrobe_id}", response_model=WardrobeResponse)
def update_wardrobe(
    wardrobe_id: UUID,
    wardrobe_data: WardrobeUpdate,
    db: Session = Depends(get_db)
):
    wardrobe = db.get(Wardrobe, wardrobe_id)

    if not wardrobe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wardrobe not found."
        )

    update_data = wardrobe_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(wardrobe, key, value)

    db.commit()
    db.refresh(wardrobe)

    return wardrobe


# DELETE WARDROBE
@router.delete("/{wardrobe_id}")
def delete_wardrobe(
    wardrobe_id: UUID,
    db: Session = Depends(get_db)
):
    wardrobe = db.get(Wardrobe, wardrobe_id)

    if not wardrobe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wardrobe not found."
        )

    db.delete(wardrobe)
    db.commit()

    return {
        "message": "Wardrobe and its clothing items deleted successfully."
    }