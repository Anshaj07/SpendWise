import { useEffect, useState } from "react";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    ArrowDownLeft,
    ArrowUpRight,
    X,
} from "lucide-react";
import api from "../api/axios";
import { formatCurrency, formatDate } from "../utils/format";
import "./Management.css";

function emptyForm() {
    return {
        title: "",
        category: "",
        amount: "",
        description: "",
        date: new Date().toLocaleDateString("en-CA"),
    };
}

export default function Transactions() {
    const [transactions, setTransactions] = useState([]);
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

    const loadTransactions = async () => {
        const response = await api.get("transactions/");
        setTransactions(response.data);
    };

    useEffect(() => {
        const loadData = async () => {
            try {
                const [transactionResponse, categoryResponse] =
                    await Promise.all([
                        api.get("transactions/"),
                        api.get("categories/"),
                    ]);

                setTransactions(transactionResponse.data);
                setCategories(categoryResponse.data);
            } catch {
                setError("Unable to load transactions.");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const handleChange = (e) => {
        setForm((previous) => ({
            ...previous,
            [e.target.name]: e.target.value,
        }));
    };

    const openAddModal = () => {
        setEditingId(null);
        setForm(emptyForm());
        setFormError("");
        setModalOpen(true);
    };

    const openEditModal = (transaction) => {
        setEditingId(transaction.id);

        setForm({
            title: transaction.title,
            category: String(transaction.category),
            amount: transaction.amount,
            description: transaction.description || "",
            date: transaction.date,
        });

        setFormError("");
        setModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError("");
        setSaving(true);

        const payload = {
            ...form,
            category: Number(form.category),
        };

        try {
            if (editingId !== null) {
                await api.patch(`transactions/${editingId}/`, payload);
            } else {
                await api.post("transactions/", payload);
            }

            setModalOpen(false);

            try {
                await loadTransactions();
            } catch {
                setError("Transaction saved, but unable to refresh the list.");
            }
        } catch (err) {
            const data = err.response?.data;

            setFormError(
                data && typeof data === "object"
                    ? Object.values(data).flat().join(" ")
                    : "Unable to save transaction."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this transaction?")) {
            return;
        }

        setError("");

        try {
            await api.delete(`transactions/${id}/`);

            setTransactions((previous) =>
                previous.filter((item) => item.id !== id)
            );
        } catch {
            setError("Unable to delete transaction.");
        }
    };

    const filteredTransactions = transactions.filter((item) => {
        const query = search.toLowerCase();

        const matchesSearch =
            item.title.toLowerCase().includes(query) ||
            item.category_name.toLowerCase().includes(query) ||
            (item.description || "").toLowerCase().includes(query);

        const matchesType = !filter || item.type === filter;

        return matchesSearch && matchesType;
    });

    const totalIncome = transactions
        .filter((item) => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const totalExpenses = transactions
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    return (
        <div className="management-page">
            <div className="management-heading">
                <div>
                    <h1>Transactions</h1>
                    <p>Manage your income and expenses.</p>
                </div>

                <button
                    className="primary-button action-button"
                    onClick={openAddModal}
                >
                    <Plus size={19} />
                    Add Transaction
                </button>
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="management-stats">
                <div className="mini-stat">
                    <span>Total Income</span>
                    <h2 className="positive">
                        {formatCurrency(totalIncome)}
                    </h2>
                </div>

                <div className="mini-stat">
                    <span>Total Expenses</span>
                    <h2 className="negative">
                        {formatCurrency(totalExpenses)}
                    </h2>
                </div>

                <div className="mini-stat">
                    <span>Total Transactions</span>
                    <h2>{transactions.length}</h2>
                </div>
            </div>

            <div className="management-panel">
                <div className="filter-bar">
                    <div className="search-box">
                        <Search size={18} />

                        <input
                            placeholder="Search transactions..."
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
                        Loading transactions...
                    </div>
                ) : filteredTransactions.length === 0 ? (
                    <div className="empty-state">
                        No transactions found.
                    </div>
                ) : (
                    <div className="table-wrapper">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Transaction</th>
                                    <th>Category</th>
                                    <th>Date</th>
                                    <th>Type</th>
                                    <th>Amount</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredTransactions.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <div className="table-transaction">
                                                <div className={`transaction-icon ${item.type}`}>
                                                    {item.type === "income" ? (
                                                        <ArrowDownLeft size={20} />
                                                    ) : (
                                                        <ArrowUpRight size={20} />
                                                    )}
                                                </div>

                                                <div>
                                                    <strong>{item.title}</strong>
                                                    <small>{item.description}</small>
                                                </div>
                                            </div>
                                        </td>

                                        <td>{item.category_name}</td>

                                        <td>{formatDate(item.date)}</td>

                                        <td>
                                            <span className={`type-badge ${item.type}`}>
                                                {item.type}
                                            </span>
                                        </td>

                                        <td className={`transaction-amount ${item.type}`}>
                                            {item.type === "income" ? "+" : "-"}
                                            {formatCurrency(item.amount)}
                                        </td>

                                        <td>
                                            <div className="table-actions">
                                                <button
                                                    className="edit-button"
                                                    title="Edit transaction"
                                                    onClick={() => openEditModal(item)}
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    className="delete-button"
                                                    title="Delete transaction"
                                                    onClick={() => handleDelete(item.id)}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {modalOpen && (
                <div className="modal-overlay">
                    <div
                        className="modal-card"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Transaction form"
                    >
                        <div className="modal-heading">
                            <h2>
                                {editingId !== null
                                    ? "Edit Transaction"
                                    : "Add Transaction"}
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
                                <label>Title</label>

                                <input
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    placeholder="e.g. Grocery shopping"
                                    maxLength={200}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Category</label>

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
                                            {category.name} ({category.type})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>Amount (₹)</label>

                                    <input
                                        type="number"
                                        name="amount"
                                        min="0.01"
                                        max="9999999999.99"
                                        step="0.01"
                                        value={form.amount}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Date</label>

                                    <input
                                        type="date"
                                        name="date"
                                        value={form.date}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Description</label>

                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    placeholder="Optional description"
                                    rows={3}
                                />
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
                                            : "Add Transaction"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}