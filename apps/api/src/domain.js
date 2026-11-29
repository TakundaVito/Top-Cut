import { randomUUID } from "node:crypto";
export const services = ["Skin fade", "Classic cut", "Beard trim", "Kids cut"];
export const barbers = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Tendai Moyo",
    shop: "The Fade Room",
    area: "Avondale",
    lat: -17.79,
    lng: 31.033,
    rating: 4.9,
    reviews: 84,
    initials: "TM",
    color: "#dbe6da",
    bio: "Clean fades, sharp lines and a relaxed chair. Specialising in textured hair and modern cuts.",
    services: [
      { name: "Skin fade", price: 8, duration: 45 },
      { name: "Classic cut", price: 6, duration: 30 },
      { name: "Beard trim", price: 4, duration: 20 },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Brian Chirwa",
    shop: "Crown Barbers",
    area: "Harare CBD",
    lat: -17.829,
    lng: 31.05,
    rating: 4.8,
    reviews: 62,
    initials: "BC",
    color: "#eadcc9",
    bio: "Classic barbering with attention to detail. A fresh look for your everyday.",
    services: [
      { name: "Skin fade", price: 10, duration: 45 },
      { name: "Classic cut", price: 7, duration: 30 },
      { name: "Kids cut", price: 5, duration: 30 },
    ],
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    name: "Kuda Dube",
    shop: "Studio 263",
    area: "Borrowdale",
    lat: -17.759,
    lng: 31.089,
    rating: 4.9,
    reviews: 103,
    initials: "KD",
    color: "#deddf0",
    bio: "Precision cuts and beard styling in a welcoming neighbourhood studio.",
    services: [
      { name: "Skin fade", price: 15, duration: 60 },
      { name: "Beard trim", price: 6, duration: 30 },
      { name: "Classic cut", price: 12, duration: 45 },
    ],
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    name: "Farai Ncube",
    shop: "Neighbourhood Cuts",
    area: "Belgravia",
    lat: -17.799,
    lng: 31.049,
    rating: 4.7,
    reviews: 39,
    initials: "FN",
    color: "#f2dcd6",
    bio: "Friendly service and affordable cuts for the whole family.",
    services: [
      { name: "Classic cut", price: 5, duration: 30 },
      { name: "Kids cut", price: 4, duration: 30 },
      { name: "Beard trim", price: 3, duration: 15 },
    ],
  },
];
export function distanceKm(a, b, c, d) {
  const r = (x) => (x * Math.PI) / 180;
  const v =
    Math.sin(r(c - a) / 2) ** 2 +
    Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(v), Math.sqrt(1 - v));
}
export function searchBarbers(
  rows,
  { service, maxPrice = 100, lat = -17.805, lng = 31.045, radius = 20 } = {},
) {
  return rows
    .map((b) => ({
      ...b,
      services: b.services.filter(
        (s) => (!service || s.name === service) && s.price <= maxPrice,
      ),
      distance: distanceKm(lat, lng, b.lat, b.lng),
    }))
    .filter((b) => b.services.length && b.distance <= radius)
    .sort((a, b) => a.distance - b.distance);
}
export class DemoStore {
  bookings = [];
  slots(barberId, date, service) {
    const b = barbers.find((b) => b.id === barberId);
    const s = b?.services.find((s) => s.name === service);
    if (!s) return [];
    const result = [];
    for (let minute = 540; minute + s.duration <= 1020; minute += 30) {
      const start = new Date(
        `${date}T${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}:00+02:00`,
      );
      const end = new Date(+start + s.duration * 60000);
      if (
        +start > Date.now() &&
        !this.bookings.some(
          (x) =>
            x.barberId === barberId &&
            x.status === "confirmed" &&
            +new Date(x.start) < +end &&
            +new Date(x.end) > +start,
        )
      )
        result.push(start.toISOString());
    }
    return result;
  }
  book({ barberId, service, start }, userId) {
    const b = barbers.find((b) => b.id === barberId);
    const s = b?.services.find((x) => x.name === service);
    const date = new Date(+new Date(start) + 7200000)
      .toISOString()
      .slice(0, 10);
    if (
      !s ||
      !this.slots(barberId, date, service).includes(
        new Date(start).toISOString(),
      )
    ) {
      const e = new Error(
        "That appointment is no longer available. Choose another time.",
      );
      e.status = 409;
      throw e;
    }
    const booking = {
      id: randomUUID(),
      barberId,
      barberName: b.name,
      shop: b.shop,
      userId,
      service,
      start: new Date(start).toISOString(),
      end: new Date(+new Date(start) + s.duration * 60000).toISOString(),
      price: s.price,
      currency: "USD",
      status: "confirmed",
    };
    this.bookings.push(booking);
    return booking;
  }
}
