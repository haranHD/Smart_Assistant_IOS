import { createContext, useContext } from 'react';
// Native modals are rendered outside the hidden navigation view.
export const ProtectedVisible = createContext(false);
export const useProtectedVisible = () => useContext(ProtectedVisible);
