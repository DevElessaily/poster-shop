import React, {useState, useEffect} from "react";
import {Package, Eye, AlertCircle, Home, ChevronLeft, MapPin, Phone, Mail, User, X, Ruler, Frame, Calendar, CreditCard, Truck} from "lucide-react";
import Navbar from "../components/Navbar";
import {useNavigate} from "react-router-dom";
import "./Orders.css";

function Orders() {
    const [orders, setOrders] = useState([]);
    const [orderItems, setOrderItems] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [loadingItems, setLoadingItems] = useState({});
    const [showUserInfoModal, setShowUserInfoModal] = useState(false);
    const [selectedOrderForModal, setSelectedOrderForModal] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                navigate('/');
                return;
            }

            // FIXED: Removed double colon
            const response = await fetch('http://192.168.0.100:3000/api/orders/my', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                setOrders(data);
            } else {
                throw new Error('Failed to fetch orders');
            }
        } catch (err) {
            console.error('Error fetching orders:', err);
            setError('Failed to load orders');
        } finally {
            setLoading(false);
        }
    };

    const fetchOrderItems = async (orderId) => {
        setLoadingItems(prev => ({...prev, [orderId]: true}));
        try {
            const token = localStorage.getItem('token');
            // FIXED: Use IP address for mobile compatibility
            const response = await fetch(`http://192.168.0.100:3000/api/orders/${orderId}/items`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const items = await response.json();
                console.log(`✅ Order ${orderId} items:`, items);
                setOrderItems(prev => ({...prev, [orderId]: items}));
            } else {
                throw new Error('Failed to fetch order items');
            }
        } catch (err) {
            console.error('Error fetching order items:', err);
            setError('Failed to load order details');
        } finally {
            setLoadingItems(prev => ({...prev, [orderId]: false}));
        }
    };

    // Enhanced image URL helper for order items
    const getOrderItemImageUrl = (url) => {
        console.log('🔍 ORDER ITEM IMAGE DEBUG:', url);

        if (!url) {
            return '/placeholder-poster.jpg';
        }

        // If it's already a full URL, use it with cache busting
        if (url.startsWith('http')) {
            const baseUrl = url.split('?')[0];
            return `${baseUrl}?v=${Date.now()}`;
        }

        // If it's a local path, construct full URL
        const backendUrl = 'http://192.168.0.100:3000';
        const cleanPath = url.startsWith('/') ? url : `/${url}`;
        return `${backendUrl}${cleanPath}?v=${Date.now()}`;
    };

    const handleViewDetails = async (order) => {
        if (selectedOrder?.id === order.id) {
            setSelectedOrder(null);
        } else {
            setSelectedOrder(order);
            if (!orderItems[order.id]) {
                await fetchOrderItems(order.id);
            }
        }
    };

    const closeUserInfoModal = () => {
        setShowUserInfoModal(false);
        setSelectedOrderForModal(null);
    };

    const getStatusColor = (status) => {
        const colors = {
            'pending': '#f59e0b',
            'processing': '#3b82f6',
            'paid': '#10b981',
            'shipped': '#8b5cf6',
            'delivered': '#10b981',
            'cancelled': '#ef4444'
        };
        return colors[status] || '#6b7280';
    };

    const getStatusText = (status) => {
        const texts = {
            'pending': 'Pending',
            'processing': 'Processing',
            'paid': 'Paid',
            'shipped': 'Shipped',
            'delivered': 'Delivered',
            'cancelled': 'Cancelled'
        };
        return texts[status] || status;
    };

    const getStatusIcon = (status) => {
        const icons = {
            'pending': <CreditCard size={16} />,
            'processing': <Package size={16} />,
            'paid': <CreditCard size={16} />,
            'shipped': <Truck size={16} />,
            'delivered': <Package size={16} />,
            'cancelled': <X size={16} />
        };
        return icons[status] || <Package size={16} />;
    };

    // Format date with time
    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <>
                <Navbar/>
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Loading your orders...</p>
                </div>
            </>
        );
    }

    return (
        <>
            <div className="user-dashboard">
                <div className="admin-header">
                    <div className="admin-header-content">
                        <div style={{display: 'flex', alignItems: 'center', gap: '20px'}}>
                            <h1>My <span className="studios">Orders</span></h1>
                        </div>
                        <div className="admin-actions">
                            <button
                                className="btn btn-outline-warning"
                                onClick={() => navigate('/shop')}
                            >
                                <Home size={16}/>
                                Browse Posters
                            </button>
                        </div>
                    </div>
                </div>

                <div className="admin-container">
                    <div className="admin-sidebar">
                        <nav className="admin-nav">
                            <div className="sidebar-stats">
                                <div className="stat-item">
                                    <span className="stat-number">{orders.length}</span>
                                    <span className="stat-label">Total Orders</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-number">
                                        {orders.filter(o => o.status === 'delivered').length}
                                    </span>
                                    <span className="stat-label">Delivered</span>
                                </div>
                                <div className="stat-item">
                                    <span className="stat-number">
                                        {orders.filter(o => o.status === 'processing').length}
                                    </span>
                                    <span className="stat-label">Processing</span>
                                </div>
                            </div>

                            <div style={{marginTop: 'auto', padding: '20px 0'}}>
                                <button
                                    className="nav-item1"
                                    onClick={() => navigate('/profile')}
                                >
                                    <Package size={20}/>
                                    Back to Profile
                                </button>
                            </div>
                        </nav>
                    </div>

                    <div className="admin-main">
                        {error && (
                            <div className="error-message">
                                <AlertCircle size={20}/>
                                <span>{error}</span>
                                <button
                                    onClick={() => setError(null)}
                                    style={{
                                        marginLeft: 'auto',
                                        background: 'none',
                                        border: 'none',
                                        color: '#c33',
                                        cursor: 'pointer'
                                    }}
                                >
                                    ×
                                </button>
                            </div>
                        )}

                        <div className="tab-content">
                            <div className="section-header">
                                <h2>Order History</h2>
                                <p>View and track all your orders</p>
                            </div>

                            {orders.length === 0 ? (
                                <div className="empty-state">
                                    <Package size={64}/>
                                    <h3>No orders yet</h3>
                                    <p>Start shopping to see your orders here</p>
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => navigate('/')}
                                    >
                                        Browse Posters
                                    </button>
                                </div>
                            ) : (
                                <div className="orders-table-container">
                                    <table className="orders-table">
                                        <thead>
                                        <tr>
                                            <th>Order ID</th>
                                            <th>Date</th>
                                            <th>Total</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {orders.map(order => (
                                            <React.Fragment key={order.id}>
                                                <tr>
                                                    <td>#{order.id}</td>
                                                    <td>
                                                        {new Date(order.created_at).toLocaleDateString('en-US', {
                                                            month: 'short',
                                                            day: 'numeric',
                                                            year: 'numeric'
                                                        })}
                                                    </td>
                                                    <td>LE {Number(order.total).toFixed(2)}</td>
                                                    <td>
                                                        <span
                                                            className="status-badge"
                                                            style={{backgroundColor: getStatusColor(order.status)}}
                                                        >
                                                            {getStatusIcon(order.status)}
                                                            {getStatusText(order.status)}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div className="action-buttons">
                                                            <button
                                                                className="btn-icon1 view"
                                                                onClick={() => handleViewDetails(order)}
                                                            >
                                                                <Package size={16}/>
                                                                {selectedOrder?.id === order.id ? 'Hide Items' : 'View Details'}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                                {selectedOrder?.id === order.id && (
                                                    <tr className="order-details-row">
                                                        <td colSpan="5">
                                                            <div className="order-details-panel">
                                                                {/* Order Header */}
                                                                <div className="order-header">
                                                                    <div className="order-header-info">
                                                                        <h4>Order #{order.id} Details</h4>
                                                                        <div className="order-meta">
                                                                            <div className="order-meta-item">
                                                                                <Calendar size={16} />
                                                                                <span>Placed on: {formatDate(order.created_at)}</span>
                                                                            </div>
                                                                            <div className="order-meta-item">
                                                                                <CreditCard size={16} />
                                                                                <span>Payment: Cash on Delivery</span>
                                                                            </div>
                                                                            <div className="order-meta-item">
                                                                                <Truck size={16} />
                                                                                <span>Shipping: Free</span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <div className="order-total-summary">
                                                                        <h5>Order Total</h5>
                                                                        <div className="order-total-amount">LE {Number(order.total).toFixed(2)}</div>
                                                                    </div>
                                                                </div>

                                                                {/* Order Items */}
                                                                <div className="order-items-section">
                                                                    <h5>Items in this Order</h5>
                                                                    {loadingItems[order.id] ? (
                                                                        <div className="loading-items">
                                                                            <div className="spinner small"></div>
                                                                            <p>Loading items...</p>
                                                                        </div>
                                                                    ) : orderItems[order.id] ? (
                                                                        <div className="order-items-grid">
                                                                            {orderItems[order.id].map(item => (
                                                                                <div key={item.id} className="order-item-card">
                                                                                    <img
                                                                                        src={getOrderItemImageUrl(item.image_url)}
                                                                                        alt={item.poster_title}
                                                                                        className="item-image"
                                                                                        onError={(e) => {
                                                                                            console.error('❌ Order item image failed:', {
                                                                                                originalUrl: item.image_url,
                                                                                                finalUrl: e.target.src,
                                                                                                itemId: item.id
                                                                                            });
                                                                                            e.target.src = '/placeholder-poster.jpg';
                                                                                        }}
                                                                                        onLoad={() => {
                                                                                            console.log('✅ Order item image loaded:', item.poster_title);
                                                                                        }}
                                                                                    />
                                                                                    <div className="item-details">
                                                                                        <h6>{item.poster_title || 'Unknown Poster'}</h6>
                                                                                        <div className="item-meta">
                                                                                            <div className="item-meta-row">
                                                                                                <span className="meta-label">Quantity:</span>
                                                                                                <span className="meta-value">{item.quantity}</span>
                                                                                            </div>
                                                                                            <div className="item-meta-row">
                                                                                                <span className="meta-label">Unit Price:</span>
                                                                                                <span className="meta-value">LE {Number(item.price).toFixed(2)}</span>
                                                                                            </div>

                                                                                            {/* Enhanced Frame Information */}
                                                                                            {item.frame_style && (
                                                                                                <div className="item-meta-row frame-info">
                                                                                                    <span className="meta-label">
                                                                                                        <Frame size={14} />
                                                                                                        Frame Style:
                                                                                                    </span>
                                                                                                    <span className="meta-value frame-value">{item.frame_style}</span>
                                                                                                </div>
                                                                                            )}
                                                                                            {item.frame_size && (
                                                                                                <div className="item-meta-row frame-info">
                                                                                                    <span className="meta-label">
                                                                                                        <Ruler size={14} />
                                                                                                        Frame Size:
                                                                                                    </span>
                                                                                                    <span className="meta-value frame-value">{item.frame_size}</span>
                                                                                                </div>
                                                                                            )}

                                                                                            <div className="item-meta-row total-row">
                                                                                                <span className="meta-label">Item Total:</span>
                                                                                                <span className="meta-value total-value">
                                                                                                    LE {(item.quantity * item.price).toFixed(2)}
                                                                                                </span>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    ) : (
                                                                        <div className="loading-items">
                                                                            <p>No items found for this order.</p>
                                                                        </div>
                                                                    )}
                                                                </div>

                                                                {/* Quick Customer Info Preview */}
                                                                <div className="customer-info-preview">
                                                                    <h5>Shipping Information</h5>
                                                                    <div className="customer-preview-grid">
                                                                        {order.customer_name && order.customer_name !== 'Not provided' && (
                                                                            <div className="customer-preview-item">
                                                                                <User size={14} />
                                                                                <span>{order.customer_name}</span>
                                                                            </div>
                                                                        )}
                                                                        {order.customer_phone && order.customer_phone !== 'Not provided' && (
                                                                            <div className="customer-preview-item">
                                                                                <Phone size={14} />
                                                                                <span>{order.customer_phone}</span>
                                                                            </div>
                                                                        )}
                                                                        {order.customer_email && order.customer_email !== 'Not provided' && (
                                                                            <div className="customer-preview-item">
                                                                                <Mail size={14} />
                                                                                <span>{order.customer_email}</span>
                                                                            </div>
                                                                        )}
                                                                        {(order.customer_address && order.customer_address !== 'Not provided') && (
                                                                            <div className="customer-preview-item full-width">
                                                                                <MapPin size={14} />
                                                                                <span>
                                                                                    {order.customer_address}
                                                                                    {order.customer_city && order.customer_city !== 'Not provided' && `, ${order.customer_city}`}
                                                                                    {order.customer_governorate && order.customer_governorate !== 'Not provided' && `, ${order.customer_governorate}`}
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export default Orders;