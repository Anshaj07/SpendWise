import { useEffect, useState } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    Layers,
    TrendingUp,
    TrendingDown,
    X,
    Search,
} from "lucide-react";
import api from "../api/axios";
import "./Management.css";

const emptyForm = {
    name: "",
    type: "expense",
};

export default function Categories() {
    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("");
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [formError, setFormError] = useState("");

    const loadCategories = async () => {
        const response = await api.get("categories/");
        setCategories(response.data);
    };

    useEffect(() => {
        const loadData = async () => {
            try {
                const response = await api.get("categories/");
                setCategories(response.data);
            } catch {
                setError("Unable to load categories.");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const openAddModal = () => {
        setEditingId(null);
        setForm({ ...emptyForm });
        setFormError("");
        setModalOpen(true);
    };

    const openEditModal = (category) => {
        setEditingId(category.id);

        setForm({
            name: category.name,
            type: category.type,
        });

        setFormError("");
        setModalOpen(true);
    };

    const handleChange = (e) => {
        setForm((previous) => ({
            ...previous,
            [e.target.name]: e.target.value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError("");
        setSaving(true);

        try {
            if (editingId !== null) {
                await api.patch(`categories/${editingId}/`, form);
            } else {
                await api.post("categories/", form);
            }

            setModalOpen(false);
            setError("");

            try {
                await loadCategories();
            } catch {
                setError("Category saved, but unable to refresh the list.");
            }
        } catch (err) {
            const data = err.response?.data;

            setFormError(
                data && typeof data === "object"
                    ? Object.values(data).flat().join(" ")
                    : "Unable to save category."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this category?")) {
            return;
        }

        setError("");

        try {
            await api.delete(`categories/${id}/`);

            setCategories((previous) =>
                previous.filter((item) => item.id !== id)
            );
        } catch (err) {
            const data = err.response?.data;

            setError(
                data && typeof data === "object"
                    ? Object.values(data).flat().join(" ")
                    : "Unable to delete category."
            );
        }
    };

    const filteredCategories = categories.filter((item) => {
        const matchesSearch = item.name
            .toLowerCase()
            .includes(search.toLowerCase());

        const matchesType = !filter || item.type === filter;

        return matchesSearch && matchesType;
    });

    const incomeCount = categories.filter(
        (item) => item.type === "income"
    ).length;

    const expenseCount = categories.filter(
        (item) => item.type === "expense"
    ).length;

    return (
        <div className="management-page">
            <div className="management-heading">
                <div>
                    <h1>Categories</h1>
                    <p>Organise your income and expenses.</p>
                </div>

                <button
                    className="primary-button action-button"
                    onClick={openAddModal}
                >
                    <Plus size={19} />
                    Add Category
                </button>
            </div>

            {error && (
                <div className="error-message">{error}</div>
            )}

            <div className="management-stats">
                <div className="mini-stat">
                    <span>Total Categories</span>
                    <h2>{categories.length}</h2>
                </div>

                <div className="mini-stat">
                    <span>Income Categories</span>
                    <h2 className="positive">{incomeCount}</h2>
                </div>

                <div className="mini-stat">
                    <span>Expense Categories</span>
                    <h2 className="negative">{expenseCount}</h2>
                </div>
            </div>

            <div className="management-panel">
                <div className="filter-bar">
                    <div className="search-box">
                        <Search size={18} />

                        <input
                            placeholder="Search categories..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        className="filter-select"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    >
                        <option value="">All Types</option>
                        <option value="income">Income</option>
                        <option value="expense">Expense</option>
                    </select>
                </div>

                {loading ? (
                    <div className="empty-state">
                        Loading categories...
                    </div>
                ) : filteredCategories.length === 0 ? (
                    <div className="empty-state">
                        <Layers size={36} />
                        <p style={{ marginTop: "12px" }}>
                            No categories found.
                        </p>
                    </div>
                ) : (
                    <div className="categories-grid">
                        {filteredCategories.map((category) => (
                            <div
                                className="category-card"
                                key={category.id}
                            >
                                <div className="category-card-top">
                                    <div
                                        className={`transaction-icon ${category.type}`}
                                    >
                                        {category.type === "income" ? (
                                            <TrendingUp size={22} />
                                        ) : (
                                            <TrendingDown size={22} />
                                        )}
                                    </div>

                                    <div className="table-actions">
                                        <button
                                            className="edit-button"
                                            title="Edit category"
                                            onClick={() => openEditModal(category)}
                                        >
                                            <Pencil size={16} />
                                        </button>

                                        <button
                                            className="delete-button"
                                            title="Delete category"
                                            onClick={() => handleDelete(category.id)}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>

                                <h3>{category.name}</h3>

                                <span
                                    className={`type-badge ${category.type}`}
                                >
                                    {category.type}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {modalOpen && (
                <div className="modal-overlay">
                    <div
                        className="modal-card"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Category form"
                    >
                        <div className="modal-heading">
                            <h2>
                                {editingId !== null
                                    ? "Edit Category"
                                    : "Add Category"}
                            </h2>

                            <button
                                className="icon-button"
                                aria-label="Close"
                                disabled={saving}
                                onClick={() => setModalOpen(false)}
                            >
                                <X size={22} />
                            </button>
                        </div>

                        {formError && (
                            <div className="error-message">
                                {formError}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Category Name</label>

                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="e.g. Shopping"
                                    maxLength={100}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Category Type</label>

                                <select
                                    name="type"
                                    value={form.type}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="expense">
                                        Expense
                                    </option>

                                    <option value="income">
                                        Income
                                    </option>
                                </select>
                            </div>

                            <div className="modal-actions">
                                <button
                                    type="button"
                                    className="secondary-button"
                                    disabled={saving}
                                    onClick={() => setModalOpen(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="primary-button"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingId !== null
                                            ? "Save Changes"
                                            : "Add Category"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}