"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

import useCartStore from "@/store/CartStore";
import CartItem from "./CartItem";

import "@/styles/Cart.scss";

const Form = dynamic(() => import("../Form/Form"), { ssr: false });

const Cart = () => {
  const cart = useCartStore((state) => state.cart);
  const clearCart = useCartStore((state) => state.clearCart);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const openForm = () => setIsFormOpen(true);
  const closeForm = () => setIsFormOpen(false);

  return cart.length > 0 ? (
    <section id="cart" className="cart">
      <h2>Корзина</h2>
      <ul>
        {cart.map((item) => (
          <CartItem title={item.title} key={"cart item " + item.title} />
        ))}
      </ul>

      <div className="cart-buttons-wrap">
        <button onClick={clearCart} className="button-grey">
          Очистить корзину
        </button>
        <button onClick={openForm} className="button">
          Оформить заявку
        </button>
      </div>

      <Form isOpen={isFormOpen} closeForm={closeForm} />
    </section>
  ) : (
    <></>
  );
};

export default Cart;
