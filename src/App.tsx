import { Routes, Route } from "react-router-dom";
import Home from "./Home";
import Auth from "./Auth";
import ProfessionalProfile from "./ProfessionalProfile";
import FindProfessionals from "./FindProfessionals";
import ProfessionalDetails from "./ProfessionalDetails";
import ProfessionalDashboard from "./ProfessionalDashboard";
import CustomerDashboard from "./CustomerDashboard";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Auth />} />
      <Route path="/signup" element={<Auth />} />
      <Route path="/professional-setup" element={<ProfessionalProfile />} />
      <Route path="/find-professionals" element={<FindProfessionals />} />
      <Route path="/professional/:id" element={<ProfessionalDetails />} />
      <Route path="/professional-dashboard" element={<ProfessionalDashboard />} />
      <Route path="/customer-dashboard" element={<CustomerDashboard />} />
    </Routes>
  );
}