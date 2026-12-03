import { KICKZONE } from "@/config/kickzone";

/** Build a WhatsApp chat link with an optional pre-filled message. */
export function getWhatsAppUrl(
  message: string = KICKZONE.whatsapp.defaultMessage
): string {
  return `https://wa.me/${KICKZONE.whatsapp.number}?text=${encodeURIComponent(message)}`;
}
