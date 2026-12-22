import { useEffect, useState } from "react";
import {
    User,
    Mail,
    Shield,
    Save,
    LogOut,
    CalendarDays,
    CheckCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import { formatDate } from "../utils/format";
import "./Management.css";

export default function Settings() {
    const { user, logout } = useAuth();

    const [profile, setProfile] = useState(user);
    const [form, setForm] = useState({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const response = await api.get("auth/profile/");

                setProfile(response.data);

                setForm({
                    first_name: response.data.first_name || "",
                    last_name: response.data.last_name || "",
                });
            } catch {
                setError("Unable to load profile.");
            }
        };

        loadProfile();
    }, []);

    const handleChange = (e) => {
        setForm((previous) => ({
            ...previous,
            [e.target.name]: e.target.value,
        }));

        setSuccess("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.patch("auth/profile/", form);

            setProfile(response.data);
            setSuccess("Profile updated successfully.");
        } catch (err) {
            const data = err.response?.data;

            setError(
                data && typeof data === "object"
                    ? Object.values(data).flat().join(" ")
                    : "Unable to update profile."
            );
        } finally {
            setSaving(false);
        }
    };

    const displayName =
        `${profile.first_name || ""} ${profile.last_name || ""}`.trim()
        || profile.username;

    return (
        <div className="management-page">
            <div className="management-heading">
                <div>
                    <h1>Settings</h1>
                    <p>Manage your profile and account preferences.</p>
                </div>
            </div>

            <div className="settings-profile management-panel">
                <div className="settings-avatar">
                    {displayName.charAt(0).toUpperCase()}
                </div>

                <div>
                    <h2>{displayName}</h2>
                    <p>@{profile.username}</p>

                    <span className="account-label">
                        Personal Account
                    </span>
                </div>
            </div>

            <div className="settings-grid">
                <div className="management-panel">
                    <div className="settings-section-heading">
                        <User size={22} />

                        <div>
                            <h2>Personal Information</h2>
                            <p>Update your profile details.</p>
                        </div>
                    </div>

                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="settings-success">
                            <CheckCircle size={18} />
                            {success}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="form-row">
                            <div className="form-group">
                                <label>First Name</label>

                                <input
                                    name="first_name"
                                    value={form.first_name}
                                    onChange={handleChange}
                                    maxLength={150}
                                />
                            </div>

                            <div className="form-group">
                                <label>Last Name</label>

                                <input
                                    name="last_name"
                                    value={form.last_name}
                                    onChange={handleChange}
                                    maxLength={150}
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label>Username</label>

                            <input
                                value={profile.username}
                                disabled
                            />
                        </div>

                        <div className="form-group">
                            <label>Email Address</label>

                            <input
                                type="email"
                                value={profile.email}
                                disabled
                            />
                        </div>

                        <button
                            type="submit"
                            className="primary-button action-button"
                            disabled={saving}
                        >
                            <Save size={18} />

                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                    </form>
                </div>

                <div className="settings-right">
                    <div className="management-panel">
                        <div className="settings-section-heading">
                            <Shield size={22} />

                            <div>
                                <h2>Account Information</h2>
                                <p>Your SpendWise account details.</p>
                            </div>
                        </div>

                        <div className="settings-info-row">
                            <User size={19} />

                            <div>
                                <span>Username</span>
                                <strong>{profile.username}</strong>
                            </div>
                        </div>

                        <div className="settings-info-row">
                            <Mail size={19} />

                            <div>
                                <span>Email</span>
                                <strong>{profile.email}</strong>
                            </div>
                        </div>

                        <div className="settings-info-row">
                            <CalendarDays size={19} />

                            <div>
                                <span>Member Since</span>

                                <strong>
                                    {profile.date_joined
                                        ? formatDate(profile.date_joined.slice(0, 10))
                                        : "Unavailable"}
                                </strong>
                            </div>
                        </div>

                        <div className="settings-info-row">
                            <Shield size={19} />

                            <div>
                                <span>Authentication</span>
                                <strong>JWT Authentication</strong>
                            </div>
                        </div>
                    </div>

                    <div className="management-panel">
                        <div className="settings-section-heading">
                            <LogOut size={22} />

                            <div>
                                <h2>Session</h2>
                                <p>Sign out of your account.</p>
                            </div>
                        </div>

                        <button
                            className="settings-logout"
                            onClick={() => {
                                if (window.confirm("Are you sure you want to log out?")) {
                                    logout();
                                }
                            }}
                        >
                            <LogOut size={18} />
                            Logout
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}