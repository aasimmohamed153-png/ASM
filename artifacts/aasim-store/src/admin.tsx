import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { Link } from 'wouter';
import {
  ArrowRight,
  Boxes,
  Check,
  CircleAlert,
  ClipboardList,
  Clock3,
  Edit3,
  Eye,
  KeyRound,
  Leaf,
  LoaderCircle,
  LogOut,
  Menu,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  seedCatalog,
  type Category,
  type Order,
  type OrderStatus,
  type Product,
} from './catalog';
import { adminEmail, auth, db, firebaseAvailable, firebaseConfigured, firebaseSetupHint } from './firebase';

const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;
const statusLabels: Record<OrderStatus, string> = {
  new: 'New',
  pending: 'Preparing',
  packed: 'Packed',
  out_for_delivery: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
const statusColors: Record<OrderStatus, string> = {
  new: 'bg-[#f7e1d9] text-[#9d4435]',
  pending: 'bg-[#fff0c2] text-[#77530f]',
  packed: 'bg-[#dcebd7] text-[#2c6738]',
  out_for_delivery: 'bg-[#dce8f0] text-[#285d75]',
  delivered: 'bg-[#e8e8df] text-[#5a675d]',
  cancelled: 'bg-[#ece8e4] text-[#81756e]',
};
const timestampText = (value: unknown) => {
  try {
    const date = typeof value === 'object' && value && 'toDate' in value && typeof value.toDate === 'function' ? value.toDate() : new Date(value as string);
    return Number.isNaN(date.getTime()) ? 'Just now' : date.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  } catch {
    return 'Just now';
  }
};

function SetupPanel({ detail }: { detail?: string }) {
  return <div className="rounded-2xl border border-[#dfc983] bg-[#fff7d9] p-4 text-sm text-[#5d4612]"><div className="flex gap-3"><CircleAlert className="mt-0.5 shrink-0" size={18} /><div><p className="font-bold">Firebase setup required</p><p className="mt-1 leading-6">{detail ?? firebaseSetupHint}</p><p className="mt-2 text-xs leading-5">In firestore.rules, replace <code className="rounded bg-[#f1dda0] px-1">REPLACE_WITH_VITE_FIREBASE_ADMIN_EMAIL</code> with your admin email, then publish the rules in Firebase Console.</p></div></div></div>;
}

function AuthGate({ onUser }: { onUser: (user: User | null) => void }) {
  const [email, setEmail] = useState(adminEmail);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (!email || email.toLowerCase() !== adminEmail) {
      setError('This sign-in is reserved for the store owner account.');
      return;
    }
    if (!auth) return;
    setBusy(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      if (result.user.email?.toLowerCase() !== adminEmail) {
        await signOut(auth);
        setError('That account is not authorised for Aasim Store admin.');
      } else onUser(result.user);
    } catch {
      setError('Sign-in failed. Check the admin email, password, and Firebase Auth setup.');
    } finally {
      setBusy(false);
    }
  };
  return <div className="flex min-h-[100dvh] items-center justify-center bg-[#173b31] p-5"><div className="absolute left-0 top-0 h-72 w-72 rounded-full border-[38px] border-[#e2a52b]/10" /><div className="relative w-full max-w-md rounded-[1.5rem] bg-[#fbf8ef] p-7 shadow-2xl sm:p-9"><div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-[#e2a52b] text-[#173b31]"><Store size={24} /></span><div><p className="font-display text-2xl text-[#173b31]">Aasim Store</p><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#718273]">Owner command centre</p></div></div><div className="mt-10"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#718273]">Private entrance</p><h1 className="mt-2 font-display text-4xl leading-tight text-[#173b31]">Welcome back,<br /><span className="text-[#b95239]">store team.</span></h1><p className="mt-3 text-sm leading-6 text-[#718273]">One account keeps your products and customer orders in the right hands.</p></div><form onSubmit={submit} className="mt-7 space-y-4"><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Admin email</span><input autoComplete="username" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" placeholder="owner@aasimstore.in" data-testid="input-admin-email" /></label><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Password</span><input autoComplete="current-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" placeholder="Your Firebase password" data-testid="input-admin-password" /></label>{error && <p className="flex gap-2 rounded-xl bg-[#f7e1d9] p-3 text-xs leading-5 text-[#8e3f32]" data-testid="status-admin-auth-error"><CircleAlert size={15} className="shrink-0" />{error}</p>}<button disabled={busy} type="submit" className="button-pop w-full rounded-full bg-[#173b31] px-4 py-3.5 text-sm font-bold text-[#fffdf8]" data-testid="button-admin-sign-in">{busy ? <><LoaderCircle size={16} className="mr-2 inline animate-spin" /> Checking account</> : <><KeyRound size={16} className="mr-2 inline" /> Sign in securely</>}</button></form><p className="mt-6 text-center text-xs leading-5 text-[#8c9a8c]"><LockIcon /> Only the configured VITE_FIREBASE_ADMIN_EMAIL can enter.</p></div></div>;
}

function LockIcon() {
  return <span className="mr-1 inline-flex align-middle"><KeyRound size={12} /></span>;
}

function ProductModal({ product, onClose, onSave }: { product: Product | null; onClose: () => void; onSave: (value: Omit<Product, 'id'>, id?: string) => Promise<void> }) {
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(String(product?.price ?? ''));
  const [mrp, setMrp] = useState(String(product?.mrp ?? ''));
  const [category, setCategory] = useState<Category>(product?.category ?? 'atta-rice-dal');
  const [stock, setStock] = useState(String(product?.stock ?? ''));
  const [image, setImage] = useState(product?.image ?? '');
  const [desc, setDesc] = useState(product?.desc ?? '');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    await onSave({ name, price: Number(price), mrp: Number(mrp || price), category, stock: Number(stock), image, desc, featured: product?.featured ?? false }, product?.id);
    setBusy(false);
  };
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#173b31]/45 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true"><div className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-[1.5rem] bg-[#fbf8ef] p-6 shadow-2xl sm:p-8"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#718273]">{product ? 'Edit listing' : 'New shelf item'}</p><h2 className="mt-1 font-display text-3xl text-[#173b31]">{product ? 'Make a change' : 'Add a product'}</h2></div><button type="button" onClick={onClose} className="rounded-full p-2 text-[#173b31]" aria-label="Close product form" data-testid="button-close-product-modal"><X size={19} /></button></div><form onSubmit={submit} className="mt-6 space-y-4"><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Product name</span><input required value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" placeholder="e.g. Ponni Rice, 5kg" data-testid="input-product-name" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Selling price (₹)</span><input required min="0" type="number" value={price} onChange={(event) => setPrice(event.target.value)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" data-testid="input-product-price" /></label><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">MRP (₹)</span><input min="0" type="number" value={mrp} onChange={(event) => setMrp(event.target.value)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" data-testid="input-product-mrp" /></label></div><div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Category</span><select value={category} onChange={(event) => setCategory(event.target.value as Category)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" data-testid="select-product-category">{Object.keys(CATEGORY_LABELS).map((key) => <option key={key} value={key}>{CATEGORY_LABELS[key as Category]}</option>)}</select></label><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Units in stock</span><input required min="0" type="number" value={stock} onChange={(event) => setStock(event.target.value)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" data-testid="input-product-stock" /></label></div><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Image URL <span className="font-normal text-[#718273]">(optional)</span></span><input type="url" value={image} onChange={(event) => setImage(event.target.value)} className="w-full rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" placeholder="https://..." data-testid="input-product-image" /></label><label className="block"><span className="mb-1.5 block text-xs font-bold text-[#25513c]">Short description</span><textarea value={desc} onChange={(event) => setDesc(event.target.value)} rows={3} className="w-full resize-none rounded-xl border border-[#dfe1d5] bg-[#fffdf8] px-3.5 py-3 text-sm outline-none focus:border-[#e2a52b]" placeholder="What should a neighbour know?" data-testid="input-product-description" /></label><div className="flex justify-end gap-3 pt-3"><button type="button" onClick={onClose} className="rounded-full border border-[#d8dacd] px-5 py-3 text-sm font-bold text-[#25513c]" data-testid="button-cancel-product">Cancel</button><button disabled={busy} type="submit" className="button-pop rounded-full bg-[#173b31] px-5 py-3 text-sm font-bold text-[#fffdf8]" data-testid="button-save-product">{busy ? 'Saving...' : product ? 'Save changes' : 'Add to shelf'}</button></div></form></div></div>;
}

function OrderCard({ order, onStatus }: { order: Order; onStatus: (id: string, status: OrderStatus) => void }) {
  const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = { new: 'pending', pending: 'packed', packed: 'out_for_delivery', out_for_delivery: 'delivered' };
  const next = nextStatus[order.status];
  return <article className="rounded-2xl border border-[#dfe1d5] bg-[#fffdf8] p-4 transition-shadow hover:shadow-sm" data-testid={`card-order-${order.id}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><h3 className="font-display text-xl text-[#173b31]">#{order.id.slice(-6).toUpperCase()}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${statusColors[order.status]}`} data-testid={`status-order-${order.id}`}>{statusLabels[order.status]}</span></div><p className="mt-1 text-xs text-[#718273]">{order.customer.name} · {order.customer.phone} · {timestampText(order.placedAt)}</p></div><strong className="font-display text-xl text-[#173b31]">{money(order.total)}</strong></div><div className="mt-4 rounded-xl bg-[#f4f5ea] p-3 text-sm leading-6 text-[#25513c]">{order.items.map((item) => <div key={`${item.productId}-${item.name}`} className="flex justify-between gap-4"><span>{item.qty} × {item.name}</span><span className="font-semibold">{money(item.price * item.qty)}</span></div>)}</div><div className="mt-3 flex items-start gap-2 text-xs leading-5 text-[#718273]"><MapPinIcon /><span>{order.customer.address}</span></div>{next && <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => onStatus(order.id, next)} className="button-pop rounded-full bg-[#173b31] px-4 py-2 text-xs font-bold text-[#fffdf8]" data-testid={`button-advance-order-${order.id}`}>{next === 'pending' ? 'Confirm & prepare' : next === 'packed' ? 'Mark packed' : next === 'out_for_delivery' ? 'Send for delivery' : 'Mark delivered'} <ArrowRight className="ml-1 inline" size={14} /></button>{(order.status === 'new' || order.status === 'pending') && <button type="button" onClick={() => onStatus(order.id, 'cancelled')} className="rounded-full border border-[#e2c3b9] px-4 py-2 text-xs font-bold text-[#9d4435]" data-testid={`button-cancel-order-${order.id}`}>Cancel order</button>}</div>}</article>;
}

function MapPinIcon() {
  return <span className="mt-0.5 inline-block h-3 w-3 shrink-0 rounded-full border-2 border-[#718273]" />;
}

export default function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [dataError, setDataError] = useState('');
  const [section, setSection] = useState<'dashboard' | 'products' | 'orders'>('dashboard');
  const [orderFilter, setOrderFilter] = useState<'active' | 'all' | OrderStatus>('active');
  const [search, setSearch] = useState('');
  const [productModal, setProductModal] = useState<Product | null | undefined>(undefined);
  const [seedBusy, setSeedBusy] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!auth) { setAuthChecked(true); return; }
    return onAuthStateChanged(auth, (nextUser) => {
      if (nextUser?.email?.toLowerCase() === adminEmail) setUser(nextUser);
      else if (nextUser && auth) void signOut(auth);
      setAuthChecked(true);
    });
  }, []);

  useEffect(() => {
    if (!user || !db) return;
    const unsubscribeProducts = onSnapshot(collection(db, 'products'), (snapshot) => setProducts(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Product)).sort((a, b) => a.name.localeCompare(b.name))), () => setDataError('Products could not be read. Publish firestore.rules and verify the Firebase project.'));
    const unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => setOrders(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Order)).sort((a, b) => timestampValue(b.placedAt) - timestampValue(a.placedAt))), () => setDataError('Orders could not be read. Your admin account may not match the published Firestore rules.'));
    return () => { unsubscribeProducts(); unsubscribeOrders(); };
  }, [user]);

  const activeOrders = useMemo(() => orders.filter((order) => !['delivered', 'cancelled'].includes(order.status)), [orders]);
  const todayRevenue = useMemo(() => orders.filter((order) => !['cancelled'].includes(order.status) && new Date(timestampValue(order.placedAt)).toDateString() === new Date().toDateString()).reduce((sum, order) => sum + order.total, 0), [orders]);
  const visibleOrders = useMemo(() => {
    const filtered = orderFilter === 'all' ? orders : orderFilter === 'active' ? activeOrders : orders.filter((order) => order.status === orderFilter);
    return filtered.filter((order) => `${order.customer.name} ${order.customer.phone} ${order.id}`.toLowerCase().includes(search.toLowerCase().trim()));
  }, [activeOrders, orderFilter, orders, search]);

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2500); };
  const saveProduct = async (value: Omit<Product, 'id'>, id?: string) => {
    if (!db) return;
    try {
      if (id) await updateDoc(doc(db, 'products', id), value);
      else await addDoc(collection(db, 'products'), value);
      setProductModal(undefined);
      notify(id ? 'Product updated.' : 'Product added to shelf.');
    } catch { setDataError('Product could not be saved. Check your Firestore rules.'); }
  };
  const seedProducts = async () => {
    if (!db) return;
    const firestore = db;
    setSeedBusy(true);
    try { await Promise.all(seedCatalog.map((product) => setDoc(doc(firestore, 'products', product.id), product))); notify('Starter shelf added to Firestore.'); }
    catch { setDataError('Starter catalog could not be published. Check firestore.rules.'); }
    finally { setSeedBusy(false); }
  };
  const removeProduct = async (product: Product) => {
    if (!db || !window.confirm(`Remove ${product.name} from the shelf?`)) return;
    try { await deleteDoc(doc(db, 'products', product.id)); notify('Product removed.'); } catch { setDataError('Product could not be removed.'); }
  };
  const updateOrderStatus = async (id: string, status: OrderStatus) => {
    if (!db) return;
    try { await updateDoc(doc(db, 'orders', id), { status }); notify(`Order marked ${statusLabels[status].toLowerCase()}.`); } catch { setDataError('Order status could not be updated. Check published rules.'); }
  };

  if (!firebaseConfigured || !firebaseAvailable) return <div className="min-h-[100dvh] bg-[#fbf8ef] p-5 sm:p-10"><div className="mx-auto max-w-3xl"><Link href="/" className="mb-8 flex items-center gap-2 text-sm font-bold text-[#25513c]" data-testid="link-back-store"><Store size={17} /> Back to store</Link><div className="rounded-[1.5rem] border border-[#e3dfd1] bg-[#fffdf8] p-6 shadow-sm sm:p-10"><h1 className="font-display text-4xl text-[#173b31]">Connect the store command centre</h1><p className="mt-3 max-w-xl text-sm leading-6 text-[#718273]">The admin screen is intentionally locked until the real Firebase project is configured. This keeps customer orders honest.</p><div className="mt-7"><SetupPanel /></div></div></div></div>;
  if (!authChecked) return <div className="flex min-h-[100dvh] items-center justify-center bg-[#173b31] text-[#f7f0df]"><LoaderCircle size={24} className="animate-spin" /><span className="ml-2 text-sm">Checking store access...</span></div>;
  if (!user) return <AuthGate onUser={setUser} />;

  const navigate = (target: 'dashboard' | 'products' | 'orders') => { setSection(target); setMobileNav(false); };
  return <div className="min-h-[100dvh] bg-[#f1f2e8] text-[#173b31]">
    <aside className={`fixed inset-y-0 left-0 z-40 w-72 transform bg-[#173b31] p-5 text-[#d0dfcf] transition-transform duration-200 lg:translate-x-0 ${mobileNav ? 'translate-x-0' : '-translate-x-full'}`}><div className="flex items-center justify-between px-2"><div className="flex items-center gap-2 text-[#fffdf8]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e2a52b] text-[#173b31]"><Store size={19} /></span><span className="font-display text-xl">Aasim Admin</span></div><button type="button" onClick={() => setMobileNav(false)} className="rounded-full p-1 lg:hidden" aria-label="Close admin menu" data-testid="button-close-admin-menu"><X size={18} /></button></div><p className="mb-8 mt-2 px-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#8fae95]">The shop, at a glance</p><nav className="space-y-1"><AdminNav active={section === 'dashboard'} icon={ClipboardList} label="Dashboard" onClick={() => navigate('dashboard')} testId="button-nav-dashboard" /><AdminNav active={section === 'products'} icon={Boxes} label="Products" count={products.length} onClick={() => navigate('products')} testId="button-nav-products" /><AdminNav active={section === 'orders'} icon={ShoppingBag} label="Orders" count={activeOrders.length} onClick={() => navigate('orders')} testId="button-nav-orders" /></nav><div className="absolute inset-x-5 bottom-5 border-t border-[#d0dfcf]/15 pt-4"><Link href="/" className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#adc5b0] hover:bg-[#25513c]" data-testid="link-view-store"><Eye size={17} /> View storefront</Link><button type="button" onClick={() => auth && void signOut(auth)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#adc5b0] hover:bg-[#25513c]" data-testid="button-admin-logout"><LogOut size={17} /> Sign out</button></div></aside>
    {mobileNav && <div className="fixed inset-0 z-30 bg-[#173b31]/30 lg:hidden" onClick={() => setMobileNav(false)} />}
    <div className="lg:pl-72"><header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#dfe1d5] bg-[#f1f2e8]/90 px-4 py-4 backdrop-blur-xl sm:px-8"><div className="flex items-center gap-3"><button type="button" onClick={() => setMobileNav(true)} className="rounded-full p-2 text-[#173b31] lg:hidden" aria-label="Open admin menu" data-testid="button-open-admin-menu"><Menu size={21} /></button><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#718273]">Aasim Store · Coimbatore</p><h1 className="font-display text-2xl text-[#173b31] sm:text-3xl">{section === 'dashboard' ? 'Good morning, store team.' : section === 'products' ? 'Your shelves' : 'Order queue'}</h1></div></div><div className="hidden items-center gap-3 sm:flex"><span className="flex items-center gap-2 rounded-full bg-[#e4eedc] px-3 py-2 text-xs font-semibold text-[#25513c]"><span className="h-2 w-2 rounded-full bg-[#3b7b48]" /> Live Firestore</span><span className="text-xs text-[#718273]">{user.email}</span></div></header><main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">{dataError && <div className="mb-5"><SetupPanel detail={dataError} /></div>}<div className="mb-6 flex items-end justify-between gap-4"><div><p className="text-sm text-[#718273]">{section === 'dashboard' ? 'A quick read on today’s rhythm.' : section === 'products' ? 'Keep the neighbourhood shelf fresh.' : 'Move every basket forward.'}</p></div>{section === 'products' && <button type="button" onClick={() => setProductModal(null)} className="button-pop flex items-center gap-2 rounded-full bg-[#173b31] px-4 py-3 text-xs font-bold text-[#fffdf8]" data-testid="button-add-product"><Plus size={16} /> Add product</button>}</div>
      {section === 'dashboard' && <Dashboard products={products} orders={orders} activeOrders={activeOrders} revenue={todayRevenue} onOrders={() => navigate('orders')} onProducts={() => navigate('products')} onStatus={updateOrderStatus} />}
      {section === 'products' && <ProductsView products={products} seedBusy={seedBusy} onSeed={seedProducts} onEdit={(product) => setProductModal(product)} onDelete={removeProduct} />}
      {section === 'orders' && <OrdersView orders={visibleOrders} filter={orderFilter} search={search} setSearch={setSearch} setFilter={setOrderFilter} onStatus={updateOrderStatus} />}
    </main></div>
    {productModal !== undefined && <ProductModal product={productModal} onClose={() => setProductModal(undefined)} onSave={saveProduct} />}
    {toast && <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[#173b31] px-5 py-3 text-xs font-bold text-[#fffdf8] shadow-xl" data-testid="status-admin-toast"><Check className="mr-1 inline" size={14} />{toast}</div>}
  </div>;
}

function AdminNav({ active, icon: Icon, label, count, onClick, testId }: { active: boolean; icon: typeof ClipboardList; label: string; count?: number; onClick: () => void; testId: string }) {
  return <button type="button" onClick={onClick} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition-colors ${active ? 'bg-[#e2a52b] text-[#173b31]' : 'text-[#adc5b0] hover:bg-[#25513c] hover:text-[#fffdf8]'}`} data-testid={testId}><Icon size={18} />{label}{count !== undefined && <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] ${active ? 'bg-[#173b31]/10' : 'bg-[#fffdf8]/10'}`}>{count}</span>}</button>;
}

function Dashboard({ products, orders, activeOrders, revenue, onOrders, onProducts, onStatus }: { products: Product[]; orders: Order[]; activeOrders: Order[]; revenue: number; onOrders: () => void; onProducts: () => void; onStatus: (id: string, status: OrderStatus) => void }) {
  return <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={ShoppingBag} label="Open baskets" value={String(activeOrders.length)} note="Need a next step" tone="red" /><Metric icon={Clock3} label="Awaiting prep" value={String(orders.filter((order) => order.status === 'pending').length)} note="Confirmed by you" tone="amber" /><Metric icon={Boxes} label="Shelf items" value={String(products.length)} note="Published products" tone="green" /><Metric icon={Leaf} label="Today’s sales" value={money(revenue)} note="Excluding cancelled" tone="green" /></div><div className="grid gap-6 xl:grid-cols-[1.25fr_.75fr]"><section className="rounded-2xl border border-[#dfe1d5] bg-[#fffdf8] p-5 sm:p-6"><div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#718273]">Needs your attention</p><h2 className="mt-1 font-display text-2xl text-[#173b31]">Latest orders</h2></div><button type="button" onClick={onOrders} className="flex items-center gap-1 text-xs font-bold text-[#25513c]" data-testid="button-dashboard-orders">All orders <ArrowRight size={14} /></button></div><div className="space-y-3">{orders.slice(0, 4).map((order) => <OrderCard key={order.id} order={order} onStatus={onStatus} />)}{orders.length === 0 && <EmptyState icon={ShoppingBag} title="No orders yet" detail="When a neighbour checks out, the basket will land here." />}</div></section><section className="rounded-2xl bg-[#173b31] p-6 text-[#fffdf8]"><p className="text-xs font-bold uppercase tracking-[.15em] text-[#e2a52b]">A small shop advantage</p><h2 className="mt-3 font-display text-3xl leading-tight">Keep the shelf<br />feeling personal.</h2><p className="mt-4 text-sm leading-6 text-[#b6cdb7]">A short, current catalog makes it easier to pick well and deliver what you promised.</p><button type="button" onClick={onProducts} className="mt-8 flex items-center gap-2 rounded-full bg-[#e2a52b] px-4 py-3 text-xs font-bold text-[#173b31]" data-testid="button-dashboard-products">Tune the shelf <Settings2 size={15} /></button></section></div></div>;
}

function Metric({ icon: Icon, label, value, note, tone }: { icon: typeof ShoppingBag; label: string; value: string; note: string; tone: 'red' | 'amber' | 'green' }) {
  const toneClass = tone === 'red' ? 'bg-[#f7e1d9] text-[#a44e3e]' : tone === 'amber' ? 'bg-[#fff0c2] text-[#77530f]' : 'bg-[#dcebd7] text-[#2c6738]';
  return <div className="rounded-2xl border border-[#dfe1d5] bg-[#fffdf8] p-5"><div className="flex items-center justify-between"><span className={`rounded-xl p-2.5 ${toneClass}`}><Icon size={18} /></span><span className="text-[10px] font-bold uppercase tracking-wide text-[#8c9a8c]">{note}</span></div><p className="mt-4 text-xs font-bold uppercase tracking-[.13em] text-[#718273]">{label}</p><p className="mt-1 font-display text-3xl text-[#173b31]" data-testid={`text-metric-${label.replaceAll(' ', '-').toLowerCase()}`}>{value}</p></div>;
}

function ProductsView({ products, seedBusy, onSeed, onEdit, onDelete }: { products: Product[]; seedBusy: boolean; onSeed: () => void; onEdit: (product: Product) => void; onDelete: (product: Product) => void }) {
  return <section className="rounded-2xl border border-[#dfe1d5] bg-[#fffdf8] p-4 sm:p-6"><div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#718273]">Live product collection</p><h2 className="mt-1 font-display text-2xl text-[#173b31]">{products.length} items on the shelf</h2></div>{products.length === 0 && <button type="button" disabled={seedBusy} onClick={onSeed} className="button-pop flex items-center gap-2 rounded-full bg-[#e2a52b] px-4 py-3 text-xs font-bold text-[#173b31]" data-testid="button-seed-catalog">{seedBusy ? <LoaderCircle size={15} className="animate-spin" /> : <RefreshCw size={15} />} Publish starter catalog</button>}</div>{products.length === 0 ? <EmptyState icon={Boxes} title="The shelf is empty" detail="Publish the Aasim starter catalog, then tailor it for your neighbourhood." /> : <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="border-b border-[#dfe1d5] text-[10px] uppercase tracking-[.14em] text-[#718273]"><th className="px-3 py-3 font-bold">Product</th><th className="px-3 py-3 font-bold">Category</th><th className="px-3 py-3 font-bold">Price</th><th className="px-3 py-3 font-bold">Stock</th><th className="px-3 py-3 font-bold">Actions</th></tr></thead><tbody>{products.map((product) => <tr key={product.id} className="border-b border-[#edf0e7] last:border-0" data-testid={`row-product-${product.id}`}><td className="px-3 py-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e4eedc] text-[#25513c]"><PackageCheck size={18} /></div><div><p className="font-semibold text-[#173b31]">{product.name}</p><p className="text-xs text-[#718273]">{product.desc}</p></div></div></td><td className="px-3 py-4 text-xs text-[#718273]">{CATEGORY_LABELS[product.category]}</td><td className="px-3 py-4 font-bold text-[#173b31]">{money(product.price)} <span className="text-xs font-normal text-[#9ba69b] line-through">{product.mrp > product.price ? money(product.mrp) : ''}</span></td><td className="px-3 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${product.stock < 10 ? 'bg-[#f7e1d9] text-[#a44e3e]' : 'bg-[#e4eedc] text-[#2c6738]'}`}>{product.stock} units</span></td><td className="px-3 py-4"><div className="flex gap-1"><button type="button" onClick={() => onEdit(product)} className="rounded-full p-2 text-[#25513c] hover:bg-[#e4eedc]" aria-label={`Edit ${product.name}`} data-testid={`button-edit-product-${product.id}`}><Edit3 size={16} /></button><button type="button" onClick={() => onDelete(product)} className="rounded-full p-2 text-[#a44e3e] hover:bg-[#f7e1d9]" aria-label={`Delete ${product.name}`} data-testid={`button-delete-product-${product.id}`}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div>}</section>;
}

function OrdersView({ orders, filter, search, setSearch, setFilter, onStatus }: { orders: Order[]; filter: 'active' | 'all' | OrderStatus; search: string; setSearch: (value: string) => void; setFilter: (value: 'active' | 'all' | OrderStatus) => void; onStatus: (id: string, status: OrderStatus) => void }) {
  const filters: Array<{ value: 'active' | 'all' | OrderStatus; label: string }> = [{ value: 'active', label: 'Open' }, { value: 'all', label: 'All' }, { value: 'new', label: 'New' }, { value: 'pending', label: 'Preparing' }, { value: 'packed', label: 'Packed' }, { value: 'out_for_delivery', label: 'On the way' }, { value: 'delivered', label: 'Delivered' }];
  return <section><div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-2 overflow-x-auto pb-1">{filters.map((item) => <button type="button" key={item.value} onClick={() => setFilter(item.value)} className={`whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold ${filter === item.value ? 'bg-[#173b31] text-[#fffdf8]' : 'border border-[#dfe1d5] bg-[#fffdf8] text-[#718273]'}`} data-testid={`button-order-filter-${item.value}`}>{item.label}</button>)}</div><label className="flex items-center rounded-full border border-[#dfe1d5] bg-[#fffdf8] px-3 py-2"><Search size={15} className="text-[#718273]" /><input value={search} onChange={(event) => setSearch(event.target.value)} className="w-full bg-transparent px-2 text-xs outline-none sm:w-52" placeholder="Search name or order" data-testid="input-order-search" /></label></div><div className="grid gap-4 lg:grid-cols-2">{orders.map((order) => <OrderCard key={order.id} order={order} onStatus={onStatus} />)}</div>{orders.length === 0 && <div className="rounded-2xl border border-dashed border-[#cbd3c1] bg-[#f4f5ea] p-14"><EmptyState icon={ClipboardList} title="This queue is clear" detail="New customer baskets will appear here in real time." /></div>}</section>;
}

function EmptyState({ icon: Icon, title, detail }: { icon: typeof ClipboardList; title: string; detail: string }) {
  return <div className="py-8 text-center"><Icon className="mx-auto text-[#78907b]" size={30} strokeWidth={1.5} /><h3 className="mt-3 font-display text-xl text-[#173b31]">{title}</h3><p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-[#718273]">{detail}</p></div>;
}

function timestampValue(value: unknown) {
  try {
    if (typeof value === 'object' && value && 'toMillis' in value && typeof value.toMillis === 'function') return value.toMillis();
    const result = new Date(value as string).getTime();
    return Number.isNaN(result) ? 0 : result;
  } catch { return 0; }
}