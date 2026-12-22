from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.wardrobe import Wardrobe
from app.models.clothing import Clothing
from app.schemas.clothing import (
    ClothingCreate,
    ClothingUpdate,
    ClothingResponse,
)

router = APIRouter(
    prefix="/api/clothes",
    tags=["Clothing"]
)


# CREATE CLOTHING
@router.post(
    "/",
    response_model=ClothingResponse,
    status_code=status.HTTP_201_CREATED
)
def create_clothing(
    clothing_data: ClothingCreate,
    db: Session = Depends(get_db)
):
    wardrobe = db.get(Wardrobe, clothing_data.wardrobe_id)

    if not wardrobe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target wardrobe not found."
        )

    clothing = Clothing(**clothing_data.model_dump())

    db.add(clothing)
    db.commit()
    db.refresh(clothing)

    return clothing


# GET ALL CLOTHING
# Optional filter: /api/clothes/?wardrobe_id=<UUID>
@router.get("/", response_model=list[ClothingResponse])
def get_clothes(
    wardrobe_id: UUID | None = None,
    db: Session = Depends(get_db)
):
    statement = select(Clothing)

    if wardrobe_id is not None:
        statement = statement.where(
            Clothing.wardrobe_id == wardrobe_id
        )

    statement = statement.order_by(Clothing.created_at.desc())

    return db.scalars(statement).all()


# GET SINGLE CLOTHING ITEM
@router.get("/{clothing_id}", response_model=ClothingResponse)
def get_clothing(
    clothing_id: UUID,
    db: Session = Depends(get_db)
):
    clothing = db.get(Clothing, clothing_id)

    if not clothing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Clothing item not found."
        )

    return clothing


# UPDATE CLOTHING OR MOVE BETWEEN WARDROBES
@router.put("/{clothing_id}", response_model=ClothingResponse)
def update_clothing(
    clothing_id: UUID,
    clothing_data: ClothingUpdate,
    db: Session = Depends(get_db)
):
    clothing = db.get(Clothing, clothing_id)

    if not clothing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Clothing item not found."
        )

    update_data = clothing_data.model_dump(exclude_unset=True)

    # Validate the destination wardrobe when moving an item.
    if "wardrobe_id" in update_data:
        target_wardrobe = db.get(
            Wardrobe,
            update_data["wardrobe_id"]
        )

        if not target_wardrobe:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Target wardrobe not found."
            )

    for key, value in update_data.items():
        setattr(clothing, key, value)

    db.commit()
    db.refresh(clothing)

    return clothing


# DELETE CLOTHING
@router.delete("/{clothing_id}")
def delete_clothing(
    clothing_id: UUID,
    db: Session = Depends(get_db)
):
    clothing = db.get(Clothing, clothing_id)

    if not clothing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Clothing item not found."
        )

    db.delete(clothing)
    db.commit()

    return {
        "message": "Clothing item deleted successfully."
    }