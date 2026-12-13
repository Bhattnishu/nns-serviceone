import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";

import Navbar from "./components/navbar/Navbar";
import Home from "./pages/home/Home";
import Services from "./pages/services/Services";
import OfferService from "./pages/offer-service/OfferService";
import ServiceDetails from "./pages/service-details/ServiceDetails";
import ProviderDetails from "./pages/provider-details/ProviderDetails";
import Login from "./pages/login/Login";
import Register from "./pages/register/Register";
import Profile from "./pages/profile/Profile";
import MyBookings from "./pages/my-bookings/MyBookings";
import ProviderBookings from "./pages/provider-bookings/ProviderBookings";
import MyServices from "./pages/my-services/MyServices";
import AdminDashboard from "./pages/admin-dashboard/AdminDashboard";


// The admin dashboard has its own header, so hide the website navbar there.
const SiteNavbar = () =>
    useLocation().pathname.startsWith("/admin-dashboard") ? null : <Navbar />;

const App = () => (
    <AuthProvider>
        <BrowserRouter>
            <SiteNavbar />

            <Routes>
                <Route path="/" element={<Home />} />
                
                <Route path="/services" element={<Services />} />

                <Route
                    path="/providers/:providerId/services/:serviceId"
                    element={<ServiceDetails />}
                />

                <Route
                    path="/providers/:id"
                    element={<ProviderDetails />}
                />

                <Route path="/profile" element={<Profile />} />

                <Route
                    path="/offer-service"
                    element={<OfferService />}
                />

                <Route
                    path="/my-bookings"
                    element={<MyBookings />}
                />
                <Route
                    path="/provider-bookings"
                    element={<ProviderBookings />}
                />

                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/my-services" element={<MyServices />} />
                <Route path="/admin-dashboard" element={<AdminDashboard />} />
                
            </Routes>
        </BrowserRouter>
    </AuthProvider>
);

export default App;
