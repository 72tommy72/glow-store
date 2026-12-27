import { BrowserRouter, Route, Routes } from "react-router-dom";
import Footer from "./components/Footer";
import Header from "./components/Header";
import RequireAuth from "./components/RequireAuth";
import { LocaleProvider } from "./i18n";
import { AuthProvider } from "./state/AuthContext";
import { CartProvider } from "./state/CartContext";
import Account from "./pages/Account";
import AccountHome from "./pages/AccountHome";
import Addresses from "./pages/Addresses";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import ConfirmEmail from "./pages/ConfirmEmail";
import Contact from "./pages/Contact";
import PasswordReset from "./pages/PasswordReset";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import AdminShell from "./pages/admin/AdminShell";
import AccountReturns from "./pages/AccountReturns";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminMessages from "./pages/admin/AdminMessages";
import OrderDetail from "./pages/OrderDetail";
import Orders from "./pages/Orders";
import ProductDetail from "./pages/ProductDetail";
import Products from "./pages/Products";
import Register from "./pages/Register";
import Returns from "./pages/Returns";
import Track from "./pages/Track";
import Shipping from "./pages/Shipping";
import Wishlist from "./pages/Wishlist";

/**
 * The whole route surface.
 *
 * Providers are ordered by what depends on what: the locale is read by every
 * string, the session decides whether there is a bag at all, and the bag is
 * fetched with the session's token, so AuthProvider has to wrap CartProvider.
 *
 * Routes that need a shopper are wrapped in RequireAuth rather than checking
 * inside the page, so a signed-out visitor is sent to sign in with a `next`
 * that brings them back to where they were.
 *
 * The catch-all is a real "not found" page. Phase 1 pointed it at the home page,
 * which meant a mistyped url silently looked like the shop had moved on.
 */
export default function App() {
    return (
        <LocaleProvider>
            <AuthProvider>
                <CartProvider>
                    <BrowserRouter>
                        <div className="flex min-h-screen flex-col">
                            <Header />
                            <main className="flex-1">
                                <Routes>
                                    <Route element={<Home />} path="/" />
                                    <Route element={<Products />} path="/products" />
                                    <Route element={<ProductDetail />} path="/product/:productId" />
                                    <Route element={<Cart />} path="/cart" />
                                    <Route element={<Login />} path="/login" />
                                    <Route element={<Register />} path="/register" />
                                    <Route element={<ConfirmEmail />} path="/confirm-email" />
                                    <Route element={<Shipping />} path="/shipping" />
                                    <Route element={<Returns />} path="/returns" />
                                    <Route element={<Track />} path="/track" />
                                    <Route element={<Contact />} path="/contact" />
                                    <Route element={<Terms />} path="/terms" />
                                    <Route element={<Privacy />} path="/privacy" />
                                    <Route element={<PasswordReset />} path="/password-reset" />

                                    <Route
                                        element={
                                            <RequireAuth>
                                                <Checkout />
                                            </RequireAuth>
                                        }
                                        path="/checkout"
                                    />

                                    {/* The order the shopper has just placed lands here. */}
                                    <Route
                                        element={
                                            <RequireAuth>
                                                <OrderDetail />
                                            </RequireAuth>
                                        }
                                        path="/order/:orderId"
                                    />

                                    <Route
                                        element={
                                            <RequireAuth>
                                                <Account />
                                            </RequireAuth>
                                        }
                                        path="/account"
                                    >
                                        <Route element={<AccountHome />} index />
                                        <Route element={<Orders />} path="orders" />
                                        <Route element={<AccountReturns />} path="returns" />
                                        <Route element={<OrderDetail />} path="orders/:orderId" />
                                        <Route element={<Addresses />} path="addresses" />
                                        <Route element={<Wishlist />} path="wishlist" />
                                    </Route>

                                    {/*
                                        The shop's own management surface. No link
                                        points here from the public site; the guard
                                        inside AdminShell checks the role and every
                                        call it makes is re-checked by the API.
                                    */}
                                    <Route
                                        element={
                                            <RequireAuth>
                                                <AdminShell />
                                            </RequireAuth>
                                        }
                                        path="/admin"
                                    >
                                        <Route element={<AdminOrders />} index />
                                        <Route element={<AdminOrders />} path="orders" />
                                        <Route element={<AdminProducts />} path="products" />
                                        <Route element={<AdminMessages />} path="messages" />
                                    </Route>

                                    <Route element={<NotFound />} path="*" />
                                </Routes>
                            </main>
                            <Footer />
                        </div>
                    </BrowserRouter>
                </CartProvider>
            </AuthProvider>
        </LocaleProvider>
    );
}
