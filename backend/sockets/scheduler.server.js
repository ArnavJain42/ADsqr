// import { Server } from "socket.io";
// import http from "http";
// import dynamoDb from "../config/dynamoDb.js";
// const cycleState = {};

// export function setupAdSocketServer(app) {
//   const server = http.createServer(app);
//   const io = new Server(server, { cors: { origin: "*" } });

//   io.on("connection", (socket) => {
//     console.log("Screen connected:", socket.id);

//     socket.on("joinScreenSlot", async ({ screenId, slotId }) => {
//       const room = `${screenId}:${slotId}`;
//       socket.join(room);

//       // Send all 20 cycles for the hour immediately on join
//       try {
//         const schedule = await getAdScheduleForSlot(screenId, slotId);
//         socket.emit("fullAdSchedule", schedule); // <-- emit all cycles
//       } catch (err) {
//         socket.emit("error", { error: err.message });
//       }

//       if (!cycleState[room]) {
//         startCycleScheduler(io, screenId, slotId, room);
//       } else {
//         sendCurrentCycle(
//           io,
//           screenId,
//           slotId,
//           room,
//           cycleState[room].currentCycle
//         );
//       }
//     });
//   });

//   return { server, io };
// }

// function startCycleScheduler(io, screenId, slotId, room) {
//   let currentCycle = 0;
//   const cyclesPerHour = 20;

//   const sendCycle = async () => {
//     await sendCurrentCycle(io, screenId, slotId, room, currentCycle);
//     currentCycle = (currentCycle + 1) % cyclesPerHour;
//   };

//   sendCycle();

//   const intervalId = setInterval(sendCycle, 3 * 60 * 1000);

//   cycleState[room] = { currentCycle, intervalId };
// }

// async function sendCurrentCycle(io, screenId, slotId, room, cycle) {
//   try {
//     const schedule = await getAdScheduleForSlot(screenId, slotId);
//     if (schedule.length > 0) {
//       io.to(room).emit("adCycle", schedule[cycle]);
//     }
//   } catch (err) {
//     io.to(room).emit("error", { error: err.message });
//   }
// }

// const DEFAULT_IMAGE_URL =
//   "https://res.cloudinary.com/dhy548whh/image/upload/v1751616715/Adsquare_logooooo_ozqfq9.jpg"; // Set your vacant image URL


// export async function getAdScheduleForSlot(screenId, slotId) {
//   const screen = await dynamoDb
//     .get({
//       TableName: "screens",
//       Key: { screenId },
//     })
//     .promise();

//   if (!screen.Item) throw new Error("Screen not found");
//   const slot = (screen.Item.slots || []).find((s) => s.slotId === slotId);
//   if (!slot) throw new Error("Slot not found");

//   const confirmedBookings = (slot.bookings || []).filter(
//     (b) => b.status === "CONFIRMED"
//   );
//   const cyclesPerHour = 20;
//   const schedule = [];

//   for (let cycle = 0; cycle < cyclesPerHour; cycle++) {
//     const cycleAds = [];

//     // Add all confirmed bookings (max 6)
//     confirmedBookings.slice(0, 6).forEach((booking, idx) => {
//       cycleAds.push({
//         order: idx + 1,
//         bookingId: booking.bookingId,
//         adImageUrl: booking.adImageUrl|| null,
//         adVideoUrl: booking.adVideoUrl|| null,
//         adDetails: booking.adDetails,
//         adDuration: 30,
//         isVacant: false,
//       });
//     });

//     for (let i = cycleAds.length; i < 6; i++) {
//       cycleAds.push({
//         order: i + 1,
//         bookingId: null,
//         adImageUrl: DEFAULT_IMAGE_URL,
//         adDetails: "Vacant Slot",
//         adDuration: 30,
//         isVacant: true,
//       });
//     }

//     schedule.push({
//       cycle: cycle + 1,
//       ads: cycleAds,
//     });
//   }
//   return schedule;
// }
import { Server } from "socket.io";
import http from "http";
import dynamoDb from "../config/dynamoDb.js";
const cycleState = {};

export function setupAdSocketServer(app) {
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: "*" } });

  io.on("connection", (socket) => {
    console.log("Screen connected:", socket.id);

    socket.on("joinScreenSlot", async ({ screenId, slotId }) => {
      const room = `${screenId}:${slotId}`;
      socket.join(room);

      try {
        const schedule = await getAdScheduleForSlot(screenId, slotId);
        socket.emit("fullAdSchedule", schedule);
      } catch (err) {
        socket.emit("error", { error: err.message });
      }

      if (!cycleState[room]) {
        startCycleScheduler(io, screenId, slotId, room);
      } else {
        sendCurrentCycle(io, screenId, slotId, room, cycleState[room].currentCycle);
      }
    });
  });

  return { server, io };
}

function startCycleScheduler(io, screenId, slotId, room) {
  let currentCycle = 0;
  const cyclesPerHour = 20;

  const sendCycle = async () => {
    await sendCurrentCycle(io, screenId, slotId, room, currentCycle);
    currentCycle = (currentCycle + 1) % cyclesPerHour;
  };

  sendCycle();

  const intervalId = setInterval(sendCycle, 3 * 60 * 1000);

  cycleState[room] = { currentCycle, intervalId };
}

async function sendCurrentCycle(io, screenId, slotId, room, cycle) {
  try {
    const schedule = await getAdScheduleForSlot(screenId, slotId);
    if (schedule.length > 0) {
      io.to(room).emit("adCycle", schedule[cycle]);
    }
  } catch (err) {
    io.to(room).emit("error", { error: err.message });
  }
}

const DEFAULT_IMAGE_URL = "https://res.cloudinary.com/dhy548whh/image/upload/v1751616715/Adsquare_logooooo_ozqfq9.jpg";

export async function getAdScheduleForSlot(screenId, slotId) {
  const screen = await dynamoDb
    .get({ TableName: "screens", Key: { screenId } })
    .promise();

  if (!screen.Item) throw new Error("Screen not found");
  const slot = (screen.Item.slots || []).find((s) => s.slotId === slotId);
  if (!slot) throw new Error("Slot not found");

  const confirmedBookings = (slot.bookings || []).filter(
    (b) => b.status === "CONFIRMED"
  );

  const cyclesPerHour = 20;
  const schedule = [];

  for (let cycle = 0; cycle < cyclesPerHour; cycle++) {
    const cycleAds = [];

    confirmedBookings.slice(0, 6).forEach((booking, idx) => {
      cycleAds.push({
        order: idx + 1,
        bookingId: booking.bookingId,
        adImageUrl: booking.adImageUrl || null,
        adVideoUrl: booking.adVideoUrl || null,
        adDetails: booking.adDetails,
        adDuration: 30,
        isVacant: false,
      });
    });

    for (let i = cycleAds.length; i < 6; i++) {
      cycleAds.push({
        order: i + 1,
        bookingId: null,
        adImageUrl: DEFAULT_IMAGE_URL,
        adDetails: "Vacant Slot",
        adDuration: 30,
        isVacant: true,
      });
    }

    schedule.push({ cycle: cycle + 1, ads: cycleAds });
  }

  return schedule;
}