import React, { useEffect, useState } from "react";
import BookingCard from "../components/BookingCard";
import { getAllCampaignsbyMail } from "../services/campaginService";
import { useSelector } from "react-redux";
import { selectUserEmail } from "../store/slices/userSlice";
import { Loader2, XCircle } from "lucide-react";

const tabs = ["ALL", "CONFIRMED", "PENDING", "CANCELLED"];

const Campaign = () => {
    const email = useSelector(selectUserEmail);

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("ALL");
    const [selectedDate, setSelectedDate] = useState("");

    useEffect(() => {
        if (!email) return;

        const fetchBookings = async () => {
            try {
                setLoading(true);
                const data = await getAllCampaignsbyMail(email);
                setBookings(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error("Error fetching bookings:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchBookings();
    }, [email]);

    // Filter & sort bookings
    const filteredBookings = (() => {
        let filtered = [...bookings];

        // Filter by tab
        if (activeTab !== "ALL") {
            filtered = filtered.filter((b) => b?.status === activeTab);
        }

        // Filter by selected date
        if (selectedDate) {
            filtered = filtered.filter((b) => {
                const bookingDate = new Date(b?.createdAt)
                    .toISOString()
                    .split("T")[0];
                return bookingDate === selectedDate;
            });
        }

        // Sort in descending order by createdAt
        return filtered.sort(
            (a, b) => new Date(b?.createdAt) - new Date(a?.createdAt)
        );
    })();

    const clearDate = () => setSelectedDate("");

    return (
        <div className="min-h-screen bg-gray-50 px-6 py-8 mt-16">
            <div className="max-w-8xl mx-auto">
                <h1 className="text-2xl font-semibold mb-6">
                    My Campaign Bookings
                </h1>

                {/* Tabs + Date Picker */}
                <div className="flex flex-wrap items-center gap-3 mb-6 border-b border-gray-200 pb-3">
                    {tabs.map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab
                                ? "bg-white border border-gray-200 shadow-sm text-blue-600"
                                : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                                }`}
                        >
                            {tab.charAt(0) + tab.slice(1).toLowerCase()}
                        </button>
                    ))}

                    {/* Date picker */}
                    <div className="flex items-center gap-2 ml-auto">
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="border rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                        {selectedDate && (
                            <button
                                onClick={clearDate}
                                className="text-gray-400 hover:text-red-500"
                                title="Clear date filter"
                            >
                                <XCircle className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Content */}
                {loading ? (
                    <div className="flex justify-center items-center py-20 text-gray-500">
                        <Loader2 className="animate-spin mr-2" />
                        Loading bookings...
                    </div>
                ) : filteredBookings.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {filteredBookings.map((booking) => (
                            <BookingCard key={booking?.bookingId} booking={booking} />
                        ))}
                    </div>
                ) : (
                    <p className="text-gray-500">
                        {selectedDate
                            ? `No ${activeTab.toLowerCase()} bookings found for ${selectedDate}`
                            : `No ${activeTab.toLowerCase()} bookings found.`}
                    </p>
                )}
            </div>
        </div>
    );
};

export default Campaign;
