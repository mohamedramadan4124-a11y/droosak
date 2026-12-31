import { Webhook } from "svix";
import User from "../models/User.js";

export async function clerkWebhook(req, res) {
  if (!process.env.CLERK_WEBHOOK_SECRET) return res.sendStatus(503);

  let event;
  try {
    const webhook = new Webhook(process.env.CLERK_WEBHOOK_SECRET);
    event = webhook.verify(req.body, {
      "svix-id": req.get("svix-id"),
      "svix-timestamp": req.get("svix-timestamp"),
      "svix-signature": req.get("svix-signature"),
    });
  } catch {
    return res.sendStatus(400);
  }

  const { type, data } = event;
  if (type === "user.deleted") {
    if (data.id) await User.findByIdAndDelete(data.id);
  } else if (type === "user.created" || type === "user.updated") {
    const email = data.email_addresses?.find((entry) => entry.id === data.primary_email_address_id);
    await User.updateOne({ _id: data.id }, {
      $set: {
        email: email?.email_address || "",
        name: [data.first_name, data.last_name].filter(Boolean).join(" "),
        imageUrl: data.image_url || "",
      },
    }, { upsert: true });
  }

  res.sendStatus(204);
}