import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import "./AdminDashboard.css";

const TABS = [
    ["providers", "Providers"],
    ["services", "Services"],
    ["categories", "Categories"],
    ["bookings", "Bookings"],
];

const errorText = (err) => {
    const data = err.response?.data;
    if (!data || typeof data !== "object") return "Something went wrong. Please try again.";
    return data.detail || Object.values(data).flat().join(" ");
};

const Badge = ({ status }) => (
    <span className={`adm-badge adm-${status.toLowerCase()}`}>{status}</span>
);

const Table = ({ headings, empty, children }) => (
    <div className="adm-table-wrap">
        <table>
            <thead>
                <tr>{headings.map((heading) => <th key={heading}>{heading}</th>)}</tr>
            </thead>
            <tbody>
                {children.length ? children : (
                    <tr><td colSpan={headings.length}>{empty}</td></tr>
                )}
            </tbody>
        </table>
    </div>
);

const AdminLogin = () => {
    const { login } = useAuth();
    const [form, setForm] = useState({ identifier: "", password: "" });
    const [error, setError] = useState("");

    const submit = async (event) => {
        event.preventDefault();
        setError("");
        try {
            // Plain axios: a wrong password must not redirect to the website login page.
            const { data } = await axios.post(`${api.defaults.baseURL}/auth/login/`, form);
            login(data.access, data.refresh);
        } catch (err) {
            setError(errorText(err));
        }
    };

    const change = (event) =>
        setForm({ ...form, [event.target.name]: event.target.value });

    return (
        <form className="adm-login" onSubmit={submit}>
            <h1>Admin login</h1>
            {error && <p className="adm-error" role="alert">{error}</p>}
            <input name="identifier" placeholder="Email or phone" aria-label="Email or phone"
                value={form.identifier} onChange={change} required />
            <input name="password" type="password" placeholder="Password" aria-label="Password"
                value={form.password} onChange={change} required />
            <button type="submit">Log in</button>
        </form>
    );
};

const Panel = () => {
    const { logout } = useAuth();
    const [tab, setTab] = useState("providers");
    const [data, setData] = useState(null);
    const [filter, setFilter] = useState("ALL");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [denied, setDenied] = useState(false);
    const [category, setCategory] = useState({ name: "", description: "" });

    const load = useCallback(async () => {
        try {
            const responses = await Promise.all(
                TABS.map(([key]) => api.get(`/dashboard/${key}/`))
            );
            setData(Object.fromEntries(
                TABS.map(([key], index) => [key, responses[index].data])
            ));
        } catch (err) {
            if (err.response?.status === 403) setDenied(true);
            else setError(errorText(err));
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    // Run one change, then reload so the screen matches the database.
    const run = async (request) => {
        setError("");
        setBusy(true);
        try {
            await request();
            await load();
            return true;
        } catch (err) {
            setError(errorText(err));
            return false;
        } finally {
            setBusy(false);
        }
    };

    const addCategory = async (event) => {
        event.preventDefault();
        if (await run(() => api.post("/dashboard/categories/", category))) {
            setCategory({ name: "", description: "" });
        }
    };

    const deleteCategory = (item) => {
        if (window.confirm(`Delete category "${item.name}"?`)) {
            run(() => api.delete(`/dashboard/categories/${item.id}/`));
        }
    };

    const actions = (type, item) => (
        <div className="adm-actions">
            {[["APPROVED", "Accept"], ["REJECTED", "Reject"]].map(([status, label]) => (
                <button key={status} type="button"
                    className={status === "REJECTED" ? "adm-danger" : ""}
                    disabled={busy || item.status === status}
                    onClick={() => run(() =>
                        api.patch(`/dashboard/${type}/${item.id}/`, { status })
                    )}>
                    {label}
                </button>
            ))}
        </div>
    );

    if (denied) {
        return (
            <div className="adm-login">
                <h1>Access denied</h1>
                <p>This account is not an admin.</p>
                <button type="button" onClick={logout}>Log in with another account</button>
            </div>
        );
    }

    const pending = (key) =>
        data?.[key].filter((item) => item.status === "PENDING").length || 0;

    const visible = (key) =>
        data[key].filter((item) => filter === "ALL" || item.status === filter);

    const statuses = tab === "bookings"
        ? ["ALL", "PENDING", "ACCEPTED", "REJECTED", "CANCELLED", "COMPLETED"]
        : ["ALL", "PENDING", "APPROVED", "REJECTED"];

    return (
        <>
            <header className="adm-header">
                <strong>ServiceOne Admin</strong>
                <div className="adm-actions">
                    <a href="/">View website</a>
                    <button type="button" onClick={logout}>Log out</button>
                </div>
            </header>

            <nav className="adm-tabs">
                {TABS.map(([key, label]) => (
                    <button key={key} type="button"
                        className={tab === key ? "adm-active" : ""}
                        onClick={() => { setTab(key); setFilter("ALL"); setError(""); }}>
                        {label}
                        {(key === "providers" || key === "services") && pending(key) > 0 &&
                            ` (${pending(key)} pending)`}
                    </button>
                ))}
            </nav>

            <main className="adm-main">
                {error && <p className="adm-error" role="alert">{error}</p>}
                {!data && !error && <p>Loading...</p>}
                {!data && error && <button type="button" onClick={() => { setError(""); load(); }}>Retry</button>}

                {data && tab !== "categories" && (
                    <label className="adm-filter">
                        Show{" "}
                        <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                            {statuses.map((status) => <option key={status}>{status}</option>)}
                        </select>
                    </label>
                )}

                {data && tab === "providers" && (
                    <Table headings={["Provider", "About", "Location", "Status", "Action"]}
                        empty="No providers found.">
                        {visible("providers").map((item) => (
                            <tr key={item.id}>
                                <td>
                                    {item.profile_photo && (
                                        <a href={item.profile_photo} target="_blank" rel="noreferrer">
                                            <img src={item.profile_photo} alt="" />
                                        </a>
                                    )}
                                    <b>{item.name}</b><br />{item.email}<br />{item.phone}
                                </td>
                                <td>{item.description}<br /><small>{item.experience_years} years experience</small></td>
                                <td>{[item.service_area, item.service_district, item.service_state, item.service_pincode].filter(Boolean).join(", ")}</td>
                                <td><Badge status={item.status} /></td>
                                <td>{actions("providers", item)}</td>
                            </tr>
                        ))}
                    </Table>
                )}

                {data && tab === "services" && (
                    <Table headings={["Service", "Provider", "Category", "Price", "Status", "Action"]}
                        empty="No services found.">
                        {visible("services").map((item) => (
                            <tr key={item.id}>
                                <td><b>{item.service_name}</b><br />{item.description}</td>
                                <td>
                                    {item.provider_name}
                                    {item.provider_status !== "APPROVED" && (
                                        <><br /><small>Provider is {item.provider_status.toLowerCase()}</small></>
                                    )}
                                </td>
                                <td>{item.category_name}</td>
                                <td>₹{item.price}</td>
                                <td><Badge status={item.status} /></td>
                                <td>{actions("services", item)}</td>
                            </tr>
                        ))}
                    </Table>
                )}

                {data && tab === "categories" && (
                    <>
                        <form className="adm-add" onSubmit={addCategory}>
                            <input placeholder="Category name" aria-label="Category name" maxLength={100} required
                                value={category.name}
                                onChange={(event) => setCategory({ ...category, name: event.target.value })} />
                            <input placeholder="Description (optional)" aria-label="Description"
                                value={category.description}
                                onChange={(event) => setCategory({ ...category, description: event.target.value })} />
                            <button type="submit" disabled={busy}>Add category</button>
                        </form>
                        <Table headings={["Name", "Description", "Services", "Action"]}
                            empty="No categories yet.">
                            {data.categories.map((item) => (
                                <tr key={item.id}>
                                    <td><b>{item.name}</b></td>
                                    <td>{item.description}</td>
                                    <td>{item.service_count}</td>
                                    <td>
                                        <button type="button" className="adm-danger"
                                            disabled={busy || item.service_count > 0}
                                            title={item.service_count > 0 ? "Used by services" : ""}
                                            onClick={() => deleteCategory(item)}>
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </Table>
                    </>
                )}

                {data && tab === "bookings" && (
                    <>
                        <p><small>View only. Providers accept or reject their own bookings.</small></p>
                        <Table headings={["Customer", "Provider", "Service", "Preferred date", "Status"]}
                            empty="No bookings found.">
                            {visible("bookings").map((item) => (
                                <tr key={item.id}>
                                    <td>{item.customer_name}</td>
                                    <td>{item.provider_name}</td>
                                    <td>{item.service_name}</td>
                                    <td>{item.preferred_date ? new Date(item.preferred_date).toLocaleString() : "-"}</td>
                                    <td><Badge status={item.status} /></td>
                                </tr>
                            ))}
                        </Table>
                    </>
                )}
            </main>
        </>
    );
};

const AdminDashboard = () => {
    const { isAuthenticated } = useAuth();

    return <div className="adm">{isAuthenticated ? <Panel /> : <AdminLogin />}</div>;
};

export default AdminDashboard;
