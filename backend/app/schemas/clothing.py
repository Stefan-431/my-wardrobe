from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class ClothingCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    wardrobe_id: UUID

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Clothing name cannot be empty.")
        return value


class ClothingUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=150)
    wardrobe_id: UUID | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        if value is None:
            return value

        value = value.strip()
        if not value:
            raise ValueError("Clothing name cannot be empty.")
        return value

    @model_validator(mode="after")
    def validate_update(self):
        if not self.model_fields_set:
            raise ValueError("Provide at least one field to update.")

        if "name" in self.model_fields_set and self.name is None:
            raise ValueError("Name cannot be null.")

        if "wardrobe_id" in self.model_fields_set and self.wardrobe_id is None:
            raise ValueError("Wardrobe ID cannot be null.")

        return self


class ClothingResponse(BaseModel):
    id: UUID
    name: str
    wardrobe_id: UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)