import { useEffect, useState } from "react";
import {
    Wallet,
    TrendingUp,
    TrendingDown,
    PiggyBank,
    ArrowUpRight,
    ArrowDownLeft,
    CalendarDays,
} from "lucide-react";
import {
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from "recharts";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import { formatCurrency, formatDate, months } from "../utils/format";
import "./Dashboard.css";

const COLORS = [
    "#34d399",
    "#60a5fa",
    "#a78bfa",
    "#fbbf24",
    "#fb7185",
    "#22d3ee",
    "#f97316",
    "#818cf8",
];

const tooltipStyle = {
    backgroundColor: "#111c2e",
    border: "1px solid #263449",
    borderRadius: "10px",
    color: "#f1f5f9",
};

function StatCard({ title, value, icon: Icon, color, subtitle }) {
    return (
        <div className="stat-card">
            <div className="stat-top">
                <span>{title}</span>

                <div className={`stat-icon ${color}`}>
                    <Icon size={21} />
                </div>
            </div>

            <h2>{value}</h2>
            <p>{subtitle}</p>
        </div>
    );
}

export default function Dashboard() {
    const { user } = useAuth();
    const today = new Date();

    const [month, setMonth] = useState(today.getMonth() + 1);
    const [year, setYear] = useState(today.getFullYear());
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        const fetchDashboard = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get("dashboard/", {
                    params: { month, year },
                });

                if (active) {
                    setData(response.data);
                }
            } catch {
                if (active) {
                    setError("Unable to load dashboard data.");
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchDashboard();

        return () => {
            active = false;
        };
    }, [month, year]);

    const summary = data?.summary || {};

    const trends = (data?.monthly_trends || []).map((item) => ({
        ...item,
        name: months[item.month - 1].slice(0, 3),
    }));

    const years = Array.from(
        { length: 10 },
        (_, i) => today.getFullYear() + 1 - i
    );

    return (
        <div className="dashboard">
            <div className="dashboard-heading">
                <div>
                    <h1>Overview</h1>
                    <p>
                        Welcome back, {user.first_name || user.username}.
                        Here is your financial overview.
                    </p>
                </div>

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

            {error && <div className="error-message">{error}</div>}

            {loading ? (
                <div className="dashboard-loading">
                    Loading your financial data...
                </div>
            ) : data && !error ? (
                <>
                    <div className="stats-grid">
                        <StatCard
                            title="Total Income"
                            value={formatCurrency(summary.total_income)}
                            icon={TrendingUp}
                            color="green"
                            subtitle="Income this month"
                        />

                        <StatCard
                            title="Total Expenses"
                            value={formatCurrency(summary.total_expenses)}
                            icon={TrendingDown}
                            color="red"
                            subtitle="Expenses this month"
                        />

                        <StatCard
                            title="Net Balance"
                            value={formatCurrency(summary.balance)}
                            icon={Wallet}
                            color="blue"
                            subtitle="Income minus expenses"
                        />

                        <StatCard
                            title="Savings Rate"
                            value={`${summary.savings_rate || 0}%`}
                            icon={PiggyBank}
                            color="purple"
                            subtitle="Percentage of income saved"
                        />
                    </div>

                    <div className="charts-grid">
                        <div className="dashboard-panel">
                            <div className="panel-heading">
                                <div>
                                    <h2>Cash Flow</h2>
                                    <p>Income vs expenses in {year}</p>
                                </div>
                            </div>

                            <div className="chart-container">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={trends}>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#263449"
                                            vertical={false}
                                        />

                                        <XAxis
                                            dataKey="name"
                                            stroke="#94a3b8"
                                            fontSize={12}
                                            axisLine={false}
                                            tickLine={false}
                                        />

                                        <YAxis
                                            stroke="#94a3b8"
                                            fontSize={11}
                                            axisLine={false}
                                            tickLine={false}
                                            tickFormatter={(value) =>
                                                value >= 1000
                                                    ? `₹${value / 1000}k`
                                                    : `₹${value}`
                                            }
                                        />

                                        <Tooltip
                                            contentStyle={tooltipStyle}
                                            formatter={(value) => formatCurrency(value)}
                                            cursor={{ fill: "#1e293b" }}
                                        />

                                        <Legend />

                                        <Bar
                                            dataKey="income"
                                            name="Income"
                                            fill="#34d399"
                                            radius={[5, 5, 0, 0]}
                                            maxBarSize={28}
                                        />

                                        <Bar
                                            dataKey="expenses"
                                            name="Expenses"
                                            fill="#fb7185"
                                            radius={[5, 5, 0, 0]}
                                            maxBarSize={28}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="dashboard-panel">
                            <div className="panel-heading">
                                <div>
                                    <h2>Expense Breakdown</h2>
                                    <p>Spending by category</p>
                                </div>
                            </div>

                            {data.category_expenses.length > 0 ? (
                                <>
                                    <div className="pie-container">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={data.category_expenses}
                                                    dataKey="amount"
                                                    nameKey="category"
                                                    innerRadius={65}
                                                    outerRadius={95}
                                                    paddingAngle={3}
                                                    stroke="none"
                                                >
                                                    {data.category_expenses.map((item, index) => (
                                                        <Cell
                                                            key={item.category}
                                                            fill={COLORS[index % COLORS.length]}
                                                        />
                                                    ))}
                                                </Pie>

                                                <Tooltip
                                                    contentStyle={tooltipStyle}
                                                    formatter={(value) => formatCurrency(value)}
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>

                                    <div className="category-legend">
                                        {data.category_expenses.map((item, index) => (
                                            <div
                                                className="legend-row"
                                                key={item.category}
                                            >
                                                <span>
                                                    <i
                                                        style={{
                                                            background: COLORS[index % COLORS.length],
                                                        }}
                                                    />
                                                    {item.category}
                                                </span>

                                                <strong>
                                                    {formatCurrency(item.amount)}
                                                </strong>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <div className="empty-state">
                                    No expenses for this month.
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bottom-grid">
                        <div className="dashboard-panel">
                            <div className="panel-heading">
                                <div>
                                    <h2>Monthly Budgets</h2>
                                    <p>Track your spending limits</p>
                                </div>

                                <Link to="/budgets">View all</Link>
                            </div>

                            {data.budgets.length > 0 ? (
                                <div className="budget-list">
                                    {data.budgets.map((budget) => {
                                        const percentage =
                                            (Number(budget.spent) /
                                                Number(budget.amount)) * 100;

                                        const color =
                                            percentage >= 100
                                                ? "#fb7185"
                                                : percentage >= 80
                                                    ? "#fbbf24"
                                                    : "#34d399";

                                        return (
                                            <div className="budget-item" key={budget.id}>
                                                <div className="budget-title">
                                                    <strong>{budget.category_name}</strong>
                                                    <span>{percentage.toFixed(1)}%</span>
                                                </div>

                                                <div className="budget-track">
                                                    <div
                                                        style={{
                                                            width: `${Math.min(percentage, 100)}%`,
                                                            background: color,
                                                        }}
                                                    />
                                                </div>

                                                <div className="budget-values">
                                                    <span>
                                                        {formatCurrency(budget.spent)} spent
                                                    </span>

                                                    <span>
                                                        {formatCurrency(budget.amount)} limit
                                                    </span>
                                                </div>

                                                <p style={{ color }}>
                                                    {Number(budget.remaining) >= 0
                                                        ? `${formatCurrency(budget.remaining)} remaining`
                                                        : `${formatCurrency(Math.abs(budget.remaining))} over budget`}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    No budgets created for this month.
                                </div>
                            )}
                        </div>

                        <div className="dashboard-panel">
                            <div className="panel-heading">
                                <div>
                                    <h2>Recent Transactions</h2>
                                    <p>Your latest financial activity</p>
                                </div>

                                <Link to="/transactions">View all</Link>
                            </div>

                            {data.recent_transactions.length > 0 ? (
                                <div className="recent-list">
                                    {data.recent_transactions.map((transaction) => (
                                        <div
                                            className="recent-item"
                                            key={transaction.id}
                                        >
                                            <div
                                                className={`transaction-icon ${transaction.type}`}
                                            >
                                                {transaction.type === "income" ? (
                                                    <ArrowDownLeft size={21} />
                                                ) : (
                                                    <ArrowUpRight size={21} />
                                                )}
                                            </div>

                                            <div className="recent-info">
                                                <strong>{transaction.title}</strong>
                                                <span>
                                                    {transaction.category_name} ·{" "}
                                                    {formatDate(transaction.date)}
                                                </span>
                                            </div>

                                            <strong
                                                className={`transaction-amount ${transaction.type}`}
                                            >
                                                {transaction.type === "income" ? "+" : "-"}
                                                {formatCurrency(transaction.amount)}
                                            </strong>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    No transactions for this month.
                                </div>
                            )}
                        </div>
                    </div>
                </>
            ) : null}
        </div>
    );
}