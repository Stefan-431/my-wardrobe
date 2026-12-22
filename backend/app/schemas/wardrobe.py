from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class WardrobeCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    location: str = Field(min_length=1, max_length=100)
    description: str | None = None

    @field_validator("name", "location")
    @classmethod
    def validate_required_text(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty.")
        return value


class WardrobeUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=100)
    location: str | None = Field(default=None, max_length=100)
    description: str | None = None

    @field_validator("name", "location")
    @classmethod
    def validate_text(cls, value):
        if value is None:
            return value

        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty.")
        return value

    @model_validator(mode="after")
    def validate_update(self):
        if not self.model_fields_set:
            raise ValueError("Provide at least one field to update.")

        if "name" in self.model_fields_set and self.name is None:
            raise ValueError("Name cannot be null.")

        if "location" in self.model_fields_set and self.location is None:
            raise ValueError("Location cannot be null.")

        return self


class WardrobeResponse(BaseModel):
    id: UUID
    name: str
    location: str
    description: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)