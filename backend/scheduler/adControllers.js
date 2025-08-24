// import { getAdScheduleForSlot } from "../sockets/scheduler.server.js";
// let sseClients = [];

// const DEFAULT_AD = {
//   order: null,
//   bookingId: null,
//   adImageUrl:
//     "https://res.cloudinary.com/dhy548whh/image/upload/v1751616715/Adsquare_logooooo_ozqfq9.jpgg",
//   adDetails: "Vacant Slot",
//   adDuration: 30,
//   isVacant: true,
// };

// //  Use a global slots array so it's shared across functions
// let slots = [];
// let currentSlotIndex = 0;

// const connectSSE = (req, res) => {
//   res.set({
//     "Content-Type": "text/event-stream",
//     "Cache-Control": "no-cache",
//     "Connection": "keep-alive",
//     "Access-Control-Allow-Origin": "*",
//   });

//   res.flushHeaders();
//   sseClients.push(res);
//   console.log("SSE client connected. Total:", sseClients.length);

//   req.on("close", () => {
//     sseClients = sseClients.filter((client) => client !== res);
//     console.log("SSE client disconnected. Total:", sseClients.length);
//   });
// };

// const triggerAdCycle = async (req, res) => {
//   const { screenId } = req.body;
//   if (!screenId) {
//     return res.status(400).json({ error: "screenId is required" });
//   }

//   let currentCycle = 0;

//   //  Step 1: Fetch slots for this screen
//   try {
//     const response = await fetch(`https://adbackend.click/api/v1/admin/get-slots/${screenId}`);
//     const data = await response.json();

//     slots = data?.response?.data?.slots?.map(slot => slot.slotId) || [];

//     if (!Array.isArray(slots) || slots.length === 0) {
//       return res.status(404).json({ error: "No slots found for this screenId" });
//     }

//     console.log("Slot IDs:", slots);
//   } catch (error) {
//     console.error("Failed to fetch slots:", error);
//     return res.status(500).json({ error: "Failed to fetch slots for screen" });
//   }

//   //  Step 2: Start slot cycle
//   const startSlotCycle = async (slotId) => {
//     try {
//       console.log(` Starting cycle for slot: ${slotId}`);

//       const schedule = await getAdScheduleForSlot(screenId, slotId);
//       let fullAds = schedule?.[0]?.ads || [];

//       // Ensure exactly 6 ads
//       fullAds = fullAds.slice(0, 6);
//       while (fullAds.length <= 6) {
//         fullAds.push({ ...DEFAULT_AD, order: fullAds.length + 1 });
//       }

//       let index = 0;

//       const streamNextAd = () => {
//         if (sseClients.length === 0) {
//           console.log("No SSE clients. Stopping stream.");
//           return;
//         }

//         const ad = fullAds[index];
//         const payload = JSON.stringify(ad);

//         sseClients.forEach((client) => {
//           client.write(`data: ${payload}\n\n`);
//           console.log(` Sent ad ${index + 1} to Slot ${slotId}`);
//         });

//         index++;

//         if (index < fullAds.length) {
//           setTimeout(streamNextAd, 1000); // 1s for testing, 30s for real use
//           // setTimeout(streamNextAd, 30 * 1000);
//         } else {
//           currentCycle++;
//           console.log(` Completed cycle ${currentCycle}/20 for slot ${slotId}`);

//           if (currentCycle < 20) {
//             setTimeout(() => {
//               index = 0;
//               streamNextAd();
//             }, 0);
//           } else {
//             currentSlotIndex = (currentSlotIndex + 1) % slots.length;
//             const nextSlotId = slots[currentSlotIndex];
//             currentCycle = 0;
//             console.log(` Switching to next slot: ${nextSlotId}`);
//             setTimeout(() => startSlotCycle(nextSlotId), 0);
//           }
//         }
//       };

//       streamNextAd();
//     } catch (error) {
//       console.error(" Error during ad cycle:", error);
//     }
//   };

//   // ✅ Start with first slot
//   const initialSlotId = slots[currentSlotIndex];
//   startSlotCycle(initialSlotId);

//   res.json({ message: ` Started streaming ads from slot ${initialSlotId}` });
// };

// export { connectSSE, triggerAdCycle };
import { getAdScheduleForSlot } from "../sockets/scheduler.server.js";

// Per-screen state management
const screenStateMap = new Map();

const DEFAULT_AD = {
  order: null,
  bookingId: null,
  adImageUrl:
    "https://res.cloudinary.com/dhy548whh/image/upload/v1751616715/Adsquare_logooooo_ozqfq9.jpgg",
  adDetails: "Vacant Slot",
  adDuration: 30,
  isVacant: true,
};

const connectSSE = (req, res) => {
  const screenId = req.query.screenId;
  if (!screenId) {
    return res.status(400).end("Missing screenId");
  }

  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "Access-Control-Allow-Origin": "*",
  });

  res.flushHeaders();

  if (!screenStateMap.has(screenId)) {
    screenStateMap.set(screenId, {
      clients: [],
      slots: [],
      currentSlotIndex: 0,
      currentCycle: 0,
    });
  }

  const state = screenStateMap.get(screenId);
  state.clients.push(res);
  console.log(`Client connected for screen ${screenId}. Total: ${state.clients.length}`);

  req.on("close", () => {
    state.clients = state.clients.filter((client) => client !== res);
    console.log(`Client disconnected for screen ${screenId}. Remaining: ${state.clients.length}`);
  });
};

const triggerAdCycle = async (req, res) => {
  const { screenId } = req.body;
  if (!screenId) {
    return res.status(400).json({ error: "screenId is required" });
  }

  let state = screenStateMap.get(screenId);
  if (!state) {
    state = {
      clients: [],
      slots: [],
      currentSlotIndex: 0,
      currentCycle: 0,
    };
    screenStateMap.set(screenId, state);
  }

  try {
    const response = await fetch(`https://adbackend.click/api/v1/admin/get-slots/${screenId}`);
    const data = await response.json();
    state.slots = data?.response?.data?.slots?.map((slot) => slot.slotId) || [];

    if (!Array.isArray(state.slots) || state.slots.length === 0) {
      return res.status(404).json({ error: "No slots found for this screenId" });
    }

    console.log(`Fetched slots for screen ${screenId}:`, state.slots);
  } catch (error) {
    console.error("Failed to fetch slots:", error);
    return res.status(500).json({ error: "Failed to fetch slots for screen" });
  }

  const startSlotCycle = async (slotId) => {
    try {
      console.log(`Starting cycle for screen ${screenId} slot: ${slotId}`);
      const schedule = await getAdScheduleForSlot(screenId, slotId);
      let fullAds = schedule?.[0]?.ads || [];

      fullAds = fullAds.slice(0, 6);
      while (fullAds.length <= 6) {
        fullAds.push({ ...DEFAULT_AD, order: fullAds.length + 1 });
      }

      let index = 0;

      const streamNextAd = () => {
        if (state.clients.length === 0) {
          console.log(`No clients for screen ${screenId}. Stopping stream.`);
          return;
        }

        const ad = fullAds[index];
        const payload = JSON.stringify(ad);

        state.clients.forEach((client) => {
          client.write(`data: ${payload}\n\n`);
        });

        index++;

        if (index < fullAds.length) {
          // setTimeout(streamNextAd, 30 * 1000); 
          setTimeout(streamNextAd, 30000);
        } else {
          state.currentCycle++;
          console.log(`Completed cycle ${state.currentCycle}/20 for slot ${slotId}`);

          if (state.currentCycle < 20) {
            setTimeout(() => {
              index = 0;
              streamNextAd();
            }, 0);
          } else {
            state.currentSlotIndex = (state.currentSlotIndex + 1) % state.slots.length;
            const nextSlotId = state.slots[state.currentSlotIndex];
            state.currentCycle = 0;
            console.log(`Switching to next slot: ${nextSlotId}`);
            setTimeout(() => startSlotCycle(nextSlotId), 0);
          }
        }
      };

      streamNextAd();
    } catch (error) {
      console.error("Error during ad cycle:", error);
    }
  };

  const initialSlotId = state.slots[state.currentSlotIndex];
  startSlotCycle(initialSlotId);

  res.json({ message: `Started streaming ads from slot ${initialSlotId}` });
};

export { connectSSE, triggerAdCycle };
