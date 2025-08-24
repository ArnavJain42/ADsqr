// import React from "react";
// import { Calendar, CheckCircle, AlertCircle, Loader2, Info } from "lucide-react";

// const BookingCard = ({ booking }) => {
//     const formatDate = (dateString) => {
//         return new Date(dateString).toLocaleDateString("en-US", {
//             year: "numeric",
//             month: "short",
//             day: "numeric",
//             hour: "2-digit",
//             minute: "2-digit",
//         });
//     };

//     const getStatusDetails = (status) => {
//         switch (status) {
//             case "CONFIRMED":
//                 return {
//                     icon: <CheckCircle className="w-4 h-4" />,
//                     color: "bg-green-100 text-green-700",
//                     text: "Confirmed",
//                 };
//             case "PENDING":
//                 return {
//                     icon: <Loader2 className="w-4 h-4 animate-spin" />,
//                     color: "bg-yellow-100 text-yellow-700",
//                     text: "Pending",
//                 };
//             case "CANCELLED":
//                 return {
//                     icon: <AlertCircle className="w-4 h-4" />,
//                     color: "bg-red-100 text-red-700",
//                     text: "Cancelled",
//                 };
//             default:
//                 return {
//                     icon: <Info className="w-4 h-4" />,
//                     color: "bg-gray-100 text-gray-700",
//                     text: status,
//                 };
//         }
//     };

//     const statusDetails = getStatusDetails(booking.status);

//     return (
//         <div
//             className="
//         w-72 bg-white rounded-xl border border-gray-100
//         shadow hover:shadow-md transition-shadow
//         overflow-hidden group
//       "
//         >
//             {/* Image section */}
//             <div className="relative h-28 bg-gray-100 overflow-hidden rounded-t-xl">
//                 <img
//                     src={booking.imageUrl || "https://placehold.co/300x180?text=Booking"}
//                     alt={booking.campaignName || "Booking"}
//                     className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
//                     onError={(e) => {
//                         e.target.src = "https://placehold.co/300x180?text=Image+Not+Found";
//                     }}
//                 />
//                 {/* Status badge */}
//                 <div
//                     className={`absolute top-2 right-2 ${statusDetails.color} px-2 py-0.5 rounded-md text-xs flex items-center gap-1`}
//                 >
//                     {statusDetails.icon}
//                     {statusDetails.text}
//                 </div>
//             </div>

//             {/* Details section */}
//             <div className="px-3 py-3 space-y-2">
//                 <h3 className="text-sm font-semibold text-gray-800 truncate">
//                     {booking.campaignName || "Unnamed Campaign"}
//                 </h3>

//                 <p className="text-xs text-gray-600 line-clamp-2">
//                     {booking.adDetails || "No description available"}
//                 </p>

//                 <div className="flex items-center text-xs text-gray-600 gap-1">
//                     <Calendar size={14} className="text-gray-400" />
//                     <span>Booked on {formatDate(booking.createdAt)}</span>
//                 </div>

//                 {/* Extra info row */}
//                 <div className="flex justify-between text-xs text-gray-600 mt-2">
//                     <span>Screen: {booking.screenId || "N/A"}</span>
//                     <span>Slot: {booking.slotId || "N/A"}</span>
//                 </div>

//                 {/* Footer with ID & Price */}
//                 <div className="flex justify-between items-center pt-2 border-t border-gray-100">
//                     <span className="text-xs text-gray-500 truncate">
//                         ID: {booking.bookingId}
//                     </span>
//                     <span className="font-bold text-blue-600 text-sm">
//                         ₹{booking.price ? booking.price.toLocaleString("en-IN") : "0"}
//                     </span>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default BookingCard;

import React from "react";
import { Calendar, CheckCircle, AlertCircle, Loader2, Info } from "lucide-react";

const BookingCard = ({ booking }) => {
    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const getStatusDetails = (status) => {
        switch (status) {
            case "CONFIRMED":
                return {
                    icon: <CheckCircle className="w-4 h-4" />,
                    color: "bg-green-100 text-green-700 border border-green-200",
                    text: "Confirmed",
                };
            case "PENDING":
                return {
                    icon: <Loader2 className="w-4 h-4 animate-spin" />,
                    color: "bg-yellow-100 text-yellow-700 border border-yellow-200",
                    text: "Pending",
                };
            case "CANCELLED":
                return {
                    icon: <AlertCircle className="w-4 h-4" />,
                    color: "bg-red-100 text-red-700 border border-red-200",
                    text: "Cancelled",
                };
            default:
                return {
                    icon: <Info className="w-4 h-4" />,
                    color: "bg-gray-100 text-gray-700 border border-gray-200",
                    text: status,
                };
        }
    };

    const statusDetails = getStatusDetails(booking.status);

    return (
        <div className="flex-shrink-0 w-85 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="p-4 space-y-4">
                {/* Header */}
                <div className="flex justify-between items-start">
                    <div className="pr-3">
                        <h3 className="font-semibold text-lg text-gray-900 truncate">
                            {booking.campaignName || "Unnamed Campaign"}
                        </h3>
                        <p className="text-sm text-gray-500 line-clamp-2 mt-1">
                            {booking.adDetails || "No description available"}
                        </p>
                    </div>
                    <span
                        className={`${statusDetails.color} text-xs px-3 py-1 rounded-full flex items-center gap-1`}
                    >
                        {statusDetails.icon}
                        {statusDetails.text}
                    </span>
                </div>

                {/* Dates */}
                <div className="flex items-center text-sm text-gray-600 gap-2">
                    <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span className="truncate">
                        Booked on {formatDate(booking.createdAt)}
                    </span>
                </div>

                {/* Screen & Slot info */}
                <div className="grid grid-cols-2 gap-4 mt-2">
                    {/* Screen */}
                    <div className="bg-gray-50 p-3 rounded-lg text-sm border border-gray-100">
                        <p className="text-gray-500 text-xs">Screen ID</p>
                        <p className="font-medium truncate">
                            {booking.screenId || "N/A"}
                        </p>
                        <p className="text-gray-500 text-xs mt-1">
                            {booking.name || "N/A"}
                        </p>
                    </div>

                    {/* Slot */}
                    <div className="bg-gray-50 p-3 rounded-lg text-sm border border-gray-100">
                        <p className="text-gray-500 text-xs">Slot ID</p>
                        <p className="font-medium truncate">
                            {booking.slotId || "N/A"}
                        </p>
                        <p className="text-gray-500 text-xs mt-1">
                            {booking.startTime || "N/A"}
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                    <div className="text-xs text-gray-500 truncate">
                        ID: {booking.bookingId}
                    </div>
                    <div className="font-bold text-blue-600 text-lg whitespace-nowrap">
                        ₹
                        {booking.price
                            ? booking.price.toLocaleString("en-IN")
                            : "0"}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BookingCard;
