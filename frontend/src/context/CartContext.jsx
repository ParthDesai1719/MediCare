
import React, { createContext, useContext, useState } from "react";

const CartContext = createContext();

export function CartProvider({ children }) {
    const [cartItems, setCartItems] = useState([]);

    const addToCart = (medicine) => {
        setCartItems((previousItems) => {
            const existingItem = previousItems.find(
                (item) => item._id === medicine._id
            );

            const availableStock = medicine.batches
                ?.filter((batch) => new Date(batch.expiryDate) >= new Date().setHours(0, 0, 0, 0))
                .reduce((total, batch) => total + batch.quantity, 0) || 0;

            if (existingItem) {
                if (existingItem.quantity >= availableStock) {
                    alert("Maximum available stock reached!");
                    return previousItems;
                }

                return previousItems.map((item) =>
                    item._id === medicine._id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }

            if (availableStock <= 0) {
                alert("This medicine is currently out of stock!");
                return previousItems;
            }

            return [...previousItems, { ...medicine, quantity: 1 }];
        });
    };

    const increaseQuantity = (medicineId) => {
        setCartItems((previousItems) =>
            previousItems.map((item) => {
                if (item._id !== medicineId) return item;

                const availableStock = item.batches
                    ?.filter((batch) => new Date(batch.expiryDate) >= new Date().setHours(0, 0, 0, 0))
                    .reduce((total, batch) => total + batch.quantity, 0) || 0;

                if (item.quantity >= availableStock) {
                    alert("Maximum available stock reached!");
                    return item;
                }

                return { ...item, quantity: item.quantity + 1 };
            })
        );
    };

    const decreaseQuantity = (medicineId) => {
        setCartItems((previousItems) =>
            previousItems
                .map((item) =>
                    item._id === medicineId
                        ? { ...item, quantity: item.quantity - 1 }
                        : item
                )
                .filter((item) => item.quantity > 0)
        );
    };

    const removeFromCart = (medicineId) => {
        setCartItems((previousItems) =>
            previousItems.filter((item) => item._id !== medicineId)
        );
    };

    const clearCart = () => {
        setCartItems([]);
    };

    const cartCount = cartItems.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const cartTotal = cartItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    return (
        <CartContext.Provider
            value={{
                cartItems,
                addToCart,
                increaseQuantity,
                decreaseQuantity,
                removeFromCart,
                clearCart,
                cartCount,
                cartTotal
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    return useContext(CartContext);
}
