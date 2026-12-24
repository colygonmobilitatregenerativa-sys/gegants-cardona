import React, { createContext, useContext, useEffect, useState } from 'react';
import { shopProducts } from '../data/shopProducts';

const CartContext = createContext();

export function CartProvider({ children }) {
  // Es recorden només els números i les quantitats: noms i preus surten sempre del catàleg d'avui
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cardona_cistella') || '[]').flatMap(([id, qty]) => {
        const product = shopProducts.find((p) => p.id === id);
        return product && qty > 0 ? [{ ...product, qty }] : [];
      });
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('cardona_cistella', JSON.stringify(cart.map((it) => [it.id, it.qty])));
    } catch {
      // Navegador sense emmagatzematge: la cistella dura el que dura la visita
    }
  }, [cart]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...product, qty: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQuantity = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalItemsCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        setCart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalAmount,
        totalItemsCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
