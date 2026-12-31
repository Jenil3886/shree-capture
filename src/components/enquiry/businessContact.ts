import { createContext, useContext } from 'react';

export type BusinessContact = {
  calling: string;
  whatsapp?: string;
  email: string;
  template?: string;
};
// Deliberately public outage channels. Never derive these from a founder
// list, a private account, a package snapshot or a cached API response.
export const outageContact: BusinessContact = {
  calling: import.meta.env.VITE_PUBLIC_FALLBACK_CALLING || '916351195084',
  email:
    import.meta.env.VITE_PUBLIC_FALLBACK_EMAIL ||
    'shreemukundamcapture@gmail.com',
};

export const ContactContext = createContext<{
  contact?: BusinessContact;
  refreshing?: boolean;
  refresh: () => void;
}>({ refresh: () => {} });
export const useBusinessContact = () => useContext(ContactContext);
