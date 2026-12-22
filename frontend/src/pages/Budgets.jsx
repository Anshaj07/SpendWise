import { useEffect, useState } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    Target,
    X,
    AlertTriangle,
    CalendarDays,
} from "lucide-react";
import api from "../api/axios";
import { formatCurrency, months } from "../utils/format";
import "./Management.css";

const today = new Date();

export default function Budgets() {
    const [budgets, setBudgets] = useState([]);
    const [categories, setCategories] = useState([]);
    const [month, setMonth] = useState(today.getMonth() + 1);
    const [year, setYear] = useState(today.getFullYear());
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [formError, setFormError] = useState("");

    const [form, setForm] = useState({
        category: "",
        amount: "",
        month: today.getMonth() + 1,
        year: today.getFullYear(),
    });

    useEffect(() => {
        let active = true;

        const loadData = async () => {
            setLoading(true);
            setError("");

            try {
                const [budgetResponse, categoryResponse] =
                    await Promise.all([
                        api.get("budgets/", {
                            params: { month, year },
                        }),
                        api.get("categories/", {
                            params: { type: "expense" },
                        }),
                    ]);

                if (active) {
                    setBudgets(budgetResponse.data);
                    setCategories(categoryResponse.data);
                }
            } catch {
                if (active) {
                    setError("Unable to load budgets.");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadData();

        return () => {
            active = false;
        };
    }, [month, year]);

    const loadBudgets = async () => {
        const response = await api.get("budgets/", {
            params: { month, year },
        });

        setBudgets(response.data);
    };

    const openAddModal = () => {
        setEditingId(null);

        setForm({
            category: "",
            amount: "",
            month,
            year,
        });

        setFormError("");
        setModalOpen(true);
    };

    const openEditModal = (budget) => {
        setEditingId(budget.id);

        setForm({
            category: String(budget.category),
            amount: budget.amount,
            month: budget.month,
            year: budget.year,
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
        setSaving(true);
        setFormError("");

        const payload = {
            ...form,
            category: Number(form.category),
            month: Number(form.month),
            year: Number(form.year),
        };

        try {
            if (editingId !== null) {
                await api.patch(`budgets/${editingId}/`, payload);
            } else {
                await api.post("budgets/", payload);
            }

            setModalOpen(false);
            setError("");

            if (payload.month !== month || payload.year !== year) {
                setMonth(payload.month);
                setYear(payload.year);
            } else {
                try {
                    await loadBudgets();
                } catch {
                    setError("Budget saved, but unable to refresh the list.");
                }
            }
        } catch (err) {
            const data = err.response?.data;

            setFormError(
                data && typeof data === "object"
                    ? Object.values(data).flat().join(" ")
                    : "Unable to save budget."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this budget?")) {
            return;
        }

        setError("");

        try {
            await api.delete(`budgets/${id}/`);

            setBudgets((previous) =>
                previous.filter((item) => item.id !== id)
            );
        } catch {
            setError("Unable to delete budget.");
        }
    };

    const totalBudget = budgets.reduce(
        (sum, item) => sum + Number(item.amount),
        0
    );

    const totalSpent = budgets.reduce(
        (sum, item) => sum + Number(item.spent),
        0
    );

    const totalRemaining = totalBudget - totalSpent;

    const years = Array.from(
        { length: 10 },
        (_, i) => today.getFullYear() + 1 - i
    );

    return (
        <div className="management-page">
            <div className="management-heading">
                <div>
                    <h1>Budgets</h1>
                    <p>Set spending limits and stay on track.</p>
                </div>

                <button
                    className="primary-button action-button"
                    onClick={openAddModal}
                >
                    <Plus size={19} />
                    Add Budget
                </button>
            </div>

            {error && (
                <div className="error-message">{error}</div>
            )}

            <div className="management-stats">
                <div className="mini-stat">
                    <span>Total Budget</span>
                    <h2>{formatCurrency(totalBudget)}</h2>
                </div>

                <div className="mini-stat">
                    <span>Total Spent</span>
                    <h2 className="negative">
                        {formatCurrency(totalSpent)}
                    </h2>
                </div>

                <div className="mini-stat">
                    <span>Total Remaining</span>
                    <h2 className={totalRemaining >= 0 ? "positive" : "negative"}>
                        {formatCurrency(totalRemaining)}
                    </h2>
                </div>
            </div>

            <div className="management-panel">
                <div className="budget-filter-bar">
                    <h2>Monthly Budgets</h2>

                    <div className="period-selector">
                        <CalendarDays size={18} />

                        <select
                            aria-label="Select month"
                            value={month}
                            onChange={(e) => setMonth(Number(e.target.value))}
                        >
                            {months.map((name, index) => (
                                <option key={name} value={index + 1}>
                                    {name}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Select year"
                            value={year}
                            onChange={(e) => setYear(Number(e.target.value))}
                        >
                            {years.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="empty-state">
                        Loading budgets...
                    </div>
                ) : budgets.length === 0 ? (
                    <div className="empty-state">
                        <Target size={36} />
                        <p style={{ marginTop: "12px" }}>
                            No budgets created for this month.
                        </p>
                    </div>
                ) : (
                    <div className="budget-cards-grid">
                        {budgets.map((budget) => {
                            const percentage =
                                (Number(budget.spent) /
                                    Number(budget.amount)) * 100;

                            const remaining = Number(budget.remaining);

                            let color = "#34d399";
                            let status = "On Track";

                            if (percentage >= 100) {
                                color = "#fb7185";
                                status = "Limit Reached";
                            } else if (percentage >= 80) {
                                color = "#fbbf24";
                                status = "Near Limit";
                            }

                            if (percentage > 100) {
                                status = "Over Budget";
                            }

                            return (
                                <div className="budget-card" key={budget.id}>
                                    <div className="budget-card-top">
                                        <div className="budget-card-icon">
                                            <Target size={22} />
                                        </div>

                                        <div className="table-actions">
                                            <button
                                                className="edit-button"
                                                title="Edit budget"
                                                onClick={() => openEditModal(budget)}
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                className="delete-button"
                                                title="Delete budget"
                                                onClick={() => handleDelete(budget.id)}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    <h3>{budget.category_name}</h3>

                                    <p className="budget-period">
                                        {months[budget.month - 1]} {budget.year}
                                    </p>

                                    <div className="budget-card-amount">
                                        <strong>
                                            {formatCurrency(budget.spent)}
                                        </strong>

                                        <span>
                                            / {formatCurrency(budget.amount)}
                                        </span>
                                    </div>

                                    <div className="budget-track">
                                        <div
                                            style={{
                                                width: `${Math.min(percentage, 100)}%`,
                                                background: color,
                                            }}
                                        />
                                    </div>

                                    <div className="budget-card-progress">
                                        <span style={{ color }}>
                                            {percentage.toFixed(1)}% utilised
                                        </span>

                                        <span>{status}</span>
                                    </div>

                                    <div className="budget-card-footer">
                                        {remaining < 0 && (
                                            <AlertTriangle
                                                size={17}
                                                color={color}
                                            />
                                        )}

                                        <span style={{ color }}>
                                            {remaining >= 0
                                                ? `${formatCurrency(remaining)} remaining`
                                                : `${formatCurrency(Math.abs(remaining))} over budget`}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {modalOpen && (
                <div className="modal-overlay">
                    <div
                        className="modal-card"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Budget form"
                    >
                        <div className="modal-heading">
                            <h2>
                                {editingId !== null
                                    ? "Edit Budget"
                                    : "Add Budget"}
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
                                <label>Expense Category</label>

                                <select
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">
                                        Select category
                                    </option>

                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Monthly Limit (₹)</label>

                                <input
                                    type="number"
                                    name="amount"
                                    min="0.01"
                                    max="9999999999.99"
                                    step="0.01"
                                    value={form.amount}
                                    onChange={handleChange}
                                    placeholder="e.g. 5000"
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>Month</label>

                                    <select
                                        name="month"
                                        value={form.month}
                                        onChange={handleChange}
                                        required
                                    >
                                        {months.map((name, index) => (
                                            <option key={name} value={index + 1}>
                                                {name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Year</label>

                                    <select
                                        name="year"
                                        value={form.year}
                                        onChange={handleChange}
                                        required
                                    >
                                        {years.map((item) => (
                                            <option key={item} value={item}>
                                                {item}
                                            </option>
                                        ))}
                                    </select>
                                </div>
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
                                            : "Create Budget"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}