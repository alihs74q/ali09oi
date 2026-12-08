import React, { createContext, useContext, useState, useEffect } from 'react';

export type Currency = 'LBP' | 'USD';

export const LBP_RATE = 90000; // 1 USD = 90,000 LBP

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (curr: Currency) => void;
  toggleCurrency: () => void;
  formatPrice: (usdPrice: number, targetCurrency?: Currency) => string;
  convertPrice: (usdPrice: number, targetCurrency?: Currency) => number;
  rate: number;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<Currency>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('oliva_currency');
      if (saved === 'USD' || saved === 'LBP') {
        return saved;
      }
    }
    // Main/default currency is LBP
    return 'LBP';
  });

  useEffect(() => {
    try {
      localStorage.setItem('oliva_currency', currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  const setCurrency = (curr: Currency) => {
    setCurrencyState(curr);
  };

  const toggleCurrency = () => {
    setCurrencyState((prev) => (prev === 'LBP' ? 'USD' : 'LBP'));
  };

  const convertPrice = (usdPrice: number, targetCurrency?: Currency): number => {
    const activeCurrency = targetCurrency || currency;
    const safeUsd = Number(usdPrice) || 0;
    if (activeCurrency === 'LBP') {
      return Math.round(safeUsd * LBP_RATE);
    }
    return safeUsd;
  };

  const formatPrice = (usdPrice: number, targetCurrency?: Currency): string => {
    const activeCurrency = targetCurrency || currency;
    const safeUsd = Number(usdPrice) || 0;
    if (activeCurrency === 'LBP') {
      const lbpAmount = Math.round(safeUsd * LBP_RATE);
      return `${lbpAmount.toLocaleString('en-US')} LBP`;
    }
    return `$${safeUsd.toFixed(2)}`;
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        toggleCurrency,
        formatPrice,
        convertPrice,
        rate: LBP_RATE,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = (): CurrencyContextType => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
