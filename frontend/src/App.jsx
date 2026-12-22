import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useEffect, useState } from "react";
import axios from "axios";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";

import {
  Shirt,
  Plus,
  MapPin,
  Trash2,
  Pencil,
  GripVertical,
  Package,
  RefreshCw,
  X,
  Check,
  Layers,
} from "lucide-react";

import "./App.css";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000",
});

// Individual clothing card: draggable
function ClothingCard({
  clothing,
  onDelete,
  onRename,
}) {
  const [isDragging, setIsDragging] = useState(false);

  // useDraggable is loaded in a small child component below.
  return (
    <DraggableClothing
      clothing={clothing}
      onDelete={onDelete}
      onRename={onRename}
      onDraggingChange={setIsDragging}
      isDragging={isDragging}
    />
  );
}


function DraggableClothing({
  clothing,
  onDelete,
  onRename,
  onDraggingChange,
  isDragging,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging: dragging,
  } = useDraggable({
    id: clothing.id,
    data: {
      wardrobeId: clothing.wardrobe_id,
    },
  });

  useEffect(() => {
    onDraggingChange(dragging);
  }, [dragging, onDraggingChange]);

  const dragStyle = {
    transform: transform
      ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
      : undefined,
    opacity: isDragging ? 0.45 : 1,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={dragStyle}
      className="clothing-item"
    >
      <button
        className="drag-handle"
        type="button"
        title="Drag to another wardrobe"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={18} />
      </button>

      <div className="clothing-icon">
        <Shirt size={20} />
      </div>

      <span className="clothing-name">{clothing.name}</span>

      <div className="clothing-actions">
        <button
          type="button"
          className="icon-button"
          title="Rename clothing"
          onClick={() => onRename(clothing)}
        >
          <Pencil size={15} />
        </button>

        <button
          type="button"
          className="icon-button delete-button"
          title="Delete clothing"
          onClick={() => onDelete(clothing)}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}

// Individual wardrobe column: droppable
function WardrobeColumn({
  wardrobe,
  clothes,
  onAddClothing,
  onDeleteWardrobe,
  onRenameWardrobe,
  onDeleteClothing,
  onRenameClothing,
}) {
  const [newClothing, setNewClothing] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const {
    setNodeRef,
    isOver,
  } = useDroppable({
    id: `wardrobe-${wardrobe.id}`,
  });

  async function handleAddClothing(event) {
    event.preventDefault();

    const name = newClothing.trim();

    if (!name) return;

    const success = await onAddClothing(name, wardrobe.id);

    if (success) {
      setNewClothing("");
      setShowAddForm(false);
    }
  }

  return (
    <section
      ref={setNodeRef}
      className={`wardrobe-card ${isOver ? "wardrobe-card-over" : ""}`}
    >
      <div className="wardrobe-card-header">
        <div className="wardrobe-heading">
          <div className="wardrobe-icon">
            <Package size={21} />
          </div>

          <div>
            <h2>{wardrobe.name}</h2>
            <p className="wardrobe-location">
              <MapPin size={13} />
              {wardrobe.location}
            </p>
          </div>
        </div>

        <div className="wardrobe-menu">
          <button
            type="button"
            className="icon-button"
            title="Rename wardrobe"
            onClick={() => onRenameWardrobe(wardrobe)}
          >
            <Pencil size={16} />
          </button>

          <button
            type="button"
            className="icon-button delete-button"
            title="Delete wardrobe"
            onClick={() => onDeleteWardrobe(wardrobe)}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="wardrobe-description">
        {wardrobe.description || "Your personal clothing collection"}
      </div>

      <div className="clothing-count">
        {clothes.length} {clothes.length === 1 ? "item" : "items"}
      </div>

      <div className="clothing-list">
        {clothes.length === 0 ? (
          <div className="empty-clothing">
            <Shirt size={27} />
            <p>No clothes here yet</p>
            <span>Add your first clothing item.</span>
          </div>
        ) : (
          clothes.map((item) => (
            <ClothingCard
              key={item.id}
              clothing={item}
              onDelete={onDeleteClothing}
              onRename={onRenameClothing}
            />
          ))
        )}
      </div>

      {showAddForm ? (
        <form className="add-clothing-form" onSubmit={handleAddClothing}>
          <input
            autoFocus
            value={newClothing}
            onChange={(event) => setNewClothing(event.target.value)}
            placeholder="e.g. Black formal shirt"
            maxLength={150}
          />

          <button
            type="submit"
            className="small-action-button"
            title="Save clothing"
          >
            <Check size={17} />
          </button>

          <button
            type="button"
            className="small-action-button cancel-action"
            onClick={() => {
              setShowAddForm(false);
              setNewClothing("");
            }}
            title="Cancel"
          >
            <X size={17} />
          </button>
        </form>
      ) : (
        <button
          type="button"
          className="add-clothing-button"
          onClick={() => setShowAddForm(true)}
        >
          <Plus size={17} />
          Add clothing
        </button>
      )}
    </section>
  );
}

function App() {
  const [wardrobes, setWardrobes] = useState([]);
  const [clothes, setClothes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [wardrobeName, setWardrobeName] = useState("");
  const [wardrobeLocation, setWardrobeLocation] = useState("");
  const [showWardrobeForm, setShowWardrobeForm] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    })
  );

  const totalClothes = clothes.length;
  const wardrobeLimitReached = wardrobes.length >= 10;

  // Load wardrobes and clothing from FastAPI.
  async function loadData() {
    try {
      setError("");

      const [wardrobeResponse, clothingResponse] = await Promise.all([
        api.get("/api/wardrobes/"),
        api.get("/api/clothes/"),
      ]);

      setWardrobes(wardrobeResponse.data);
      setClothes(clothingResponse.data);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
          "Unable to connect to the backend. Make sure FastAPI is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function showApiError(err, fallback) {
    console.error(err);

    const detail = err.response?.data?.detail;

    setError(
      typeof detail === "string"
        ? detail
        : detail
          ? JSON.stringify(detail)
          : fallback
    );
  }

  // CREATE WARDROBE
  async function handleCreateWardrobe(event) {
    event.preventDefault();

    const name = wardrobeName.trim();
    const location = wardrobeLocation.trim();

    if (!name || !location) {
      setError("Please enter both a wardrobe name and location.");
      return;
    }

    try {
      await api.post("/api/wardrobes/", {
        name,
        location,
        description: "",
      });

      setWardrobeName("");
      setWardrobeLocation("");
      setShowWardrobeForm(false);

      await loadData();
    } catch (err) {
      showApiError(err, "Could not create wardrobe.");
    }
  }

  // RENAME WARDROBE
  async function handleRenameWardrobe(wardrobe) {
    const name = window.prompt("Enter the new wardrobe name:", wardrobe.name);

    if (name === null || !name.trim()) return;

    try {
      await api.put(`/api/wardrobes/${wardrobe.id}`, {
        name: name.trim(),
      });

      await loadData();
    } catch (err) {
      showApiError(err, "Could not rename wardrobe.");
    }
  }

  // DELETE WARDROBE
  async function handleDeleteWardrobe(wardrobe) {
    const confirmed = window.confirm(
      `Delete "${wardrobe.name}" and all its clothing items?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/api/wardrobes/${wardrobe.id}`);
      await loadData();
    } catch (err) {
      showApiError(err, "Could not delete wardrobe.");
    }
  }

  // CREATE CLOTHING
  async function handleAddClothing(name, wardrobeId) {
    try {
      await api.post("/api/clothes/", {
        name,
        wardrobe_id: wardrobeId,
      });

      await loadData();
      return true;
    } catch (err) {
      showApiError(err, "Could not add clothing.");
      return false;
    }
  }

  // RENAME CLOTHING
  async function handleRenameClothing(clothing) {
    const name = window.prompt(
      "Enter the new clothing name:",
      clothing.name
    );

    if (name === null || !name.trim()) return;

    try {
      await api.put(`/api/clothes/${clothing.id}`, {
        name: name.trim(),
      });

      await loadData();
    } catch (err) {
      showApiError(err, "Could not rename clothing.");
    }
  }

  // DELETE CLOTHING
  async function handleDeleteClothing(clothing) {
    const confirmed = window.confirm(
      `Delete "${clothing.name}"?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/api/clothes/${clothing.id}`);
      await loadData();
    } catch (err) {
      showApiError(err, "Could not delete clothing.");
    }
  }

  // MOVE CLOTHING BETWEEN WARDROBES
  async function handleDragEnd(event) {
    const { active, over } = event;

    if (!over) return;

    const clothingId = active.id;
    const targetWardrobeId = String(over.id).replace("wardrobe-", "");
    const currentWardrobeId = active.data.current?.wardrobeId;

    if (!targetWardrobeId || targetWardrobeId === currentWardrobeId) {
      return;
    }

    try {
      await api.put(`/api/clothes/${clothingId}`, {
        wardrobe_id: targetWardrobeId,
      });

      await loadData();
    } catch (err) {
      showApiError(err, "Could not move clothing.");
    }
  }

  const wardrobeColumns = wardrobes.map((wardrobe) => ({
    ...wardrobe,
    clothes: clothes.filter(
      (item) => item.wardrobe_id === wardrobe.id
    ),
  }));

  return (
    <div className="app-shell">
      <header className="topbar">
        <a href="/" className="brand">
          <div className="brand-icon">
            <Shirt size={24} />
          </div>
          <span>MyWardrobe</span>
        </a>

        <div className="topbar-right">
          <span className="version-label">PERSONAL SPACE · V1</span>
          <div className="avatar">M</div>
        </div>
      </header>

      <main className="main-content">
        <section className="welcome-section">
          <div>
            <p className="eyebrow">YOUR PERSONAL COLLECTION</p>
            <h1>Your wardrobe,<br />all in one place.</h1>
            <p className="welcome-description">
              Keep track of what you own, wherever you keep it.
            </p>
          </div>

          <div className="welcome-decoration">
            <Layers size={76} strokeWidth={1} />
          </div>
        </section>

        <section className="stats-row">
          <div className="stat-card">
            <div className="stat-icon">
              <Package size={20} />
            </div>
            <div>
              <span className="stat-label">Wardrobes</span>
              <strong>{wardrobes.length} / 10</strong>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">
              <Shirt size={20} />
            </div>
            <div>
              <span className="stat-label">Total clothing</span>
              <strong>{totalClothes}</strong>
            </div>
          </div>
        </section>

        {error && (
          <div className="error-banner">
            <span>{String(error)}</span>
            <button
              type="button"
              onClick={() => setError("")}
              title="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <section className="wardrobe-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR COLLECTION</p>
              <h2>My wardrobes</h2>
              <p className="section-description">
                Drag clothing items from one wardrobe to another.
              </p>
            </div>

            <button
              type="button"
              className="primary-button"
              disabled={wardrobeLimitReached}
              onClick={() => setShowWardrobeForm((value) => !value)}
            >
              <Plus size={18} />
              Add wardrobe
            </button>
          </div>

          {showWardrobeForm && (
            <form
              className="wardrobe-create-form"
              onSubmit={handleCreateWardrobe}
            >
              <div className="form-heading">
                <h3>Create a new wardrobe</h3>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => setShowWardrobeForm(false)}
                  title="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="form-fields">
                <label>
                  Wardrobe name
                  <input
                    value={wardrobeName}
                    onChange={(event) => setWardrobeName(event.target.value)}
                    placeholder="e.g. Hometown Wardrobe"
                    maxLength={100}
                    required
                  />
                </label>

                <label>
                  Location
                  <input
                    value={wardrobeLocation}
                    onChange={(event) => setWardrobeLocation(event.target.value)}
                    placeholder="e.g. Home, Room"
                    maxLength={100}
                    required
                  />
                </label>
              </div>

              <div className="form-footer">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowWardrobeForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  <Plus size={17} />
                  Create wardrobe
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="loading-state">
              <RefreshCw className="spin" size={25} />
              <p>Loading your wardrobes...</p>
            </div>
          ) : wardrobes.length === 0 ? (
            <div className="empty-wardrobes">
              <div className="empty-icon">
                <Package size={35} />
              </div>
              <h3>Your wardrobe journey starts here</h3>
              <p>
                Create your first wardrobe to start organizing your clothes.
              </p>
              <button
                type="button"
                className="primary-button"
                onClick={() => setShowWardrobeForm(true)}
              >
                <Plus size={18} />
                Create your first wardrobe
              </button>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              onDragEnd={handleDragEnd}
            >
              <div className="wardrobe-grid">
                {wardrobeColumns.map((wardrobe) => (
                  <WardrobeColumn
                    key={wardrobe.id}
                    wardrobe={wardrobe}
                    clothes={wardrobe.clothes}
                    onAddClothing={handleAddClothing}
                    onDeleteWardrobe={handleDeleteWardrobe}
                    onRenameWardrobe={handleRenameWardrobe}
                    onDeleteClothing={handleDeleteClothing}
                    onRenameClothing={handleRenameClothing}
                  />
                ))}
              </div>
            </DndContext>
          )}
        </section>

        <footer className="app-footer">
          <span>Made for your everyday wardrobe.</span>
          <span>MyWardrobe · V1</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
