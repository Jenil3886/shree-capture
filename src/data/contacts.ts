export const studioInstagram = {
  label: '@shreemukundamcapture',
  url: 'https://instagram.com/shreemukundamcapture',
} as const;

export const studioName = 'Shree Capture';
export function formatPhone(phone: string) {
  if (!/^91\d{10}$/.test(phone)) return '+' + phone;
  return `+${phone.slice(0, 2)} ${phone.slice(2, 7)} ${phone.slice(7)}`;
}
