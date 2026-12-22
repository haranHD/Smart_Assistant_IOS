import type { PinVault } from './pin';
// Metro selects vault.ios.ts on iOS. Browser sessions stay cookie-based.
export const vault: PinVault | undefined = undefined;
