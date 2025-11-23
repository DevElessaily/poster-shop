// AdminDashboard.jsx - UPDATED TO MATCH BACKEND STRUCTURE
import React, { useState, useEffect } from 'react';
import {
    FaBox,
    FaShoppingCart,
    FaUsers,
    FaPlus,
    FaEdit,
    FaTrash,
    FaEye,
    FaTimes,
    FaCheckCircle,
    FaExclamationCircle,
    FaInfo,
    FaExternalLinkAlt,
    FaRuler,
    FaPalette,
    FaMapMarkerAlt,
    FaEnvelope,
    FaPhone,
    FaUser,
    FaTag,
    FaPercent,
    FaTruck,
    FaCog,
    FaStickyNote
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import './AdminDashboard.css';

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('posters');
    const [posters, setPosters] = useState([]);
    const [orders, setOrders] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showDeliveryModal, setShowDeliveryModal] = useState(false);
    const [showFramePricingModal, setShowFramePricingModal] = useState(false);
    const [editingPoster, setEditingPoster] = useState(null);
    const [newCategory, setNewCategory] = useState('');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [orderItems, setOrderItems] = useState({});
    const [showOrderModal, setShowOrderModal] = useState(false);
    const [loadingOrderItems, setLoadingOrderItems] = useState({});
    const navigate = useNavigate();

    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmMessage, setConfirmMessage] = useState('');
    const [actionCallback, setActionCallback] = useState(null);

    // Order Note Modal State
    const [showOrderNoteModal, setShowOrderNoteModal] = useState(false);
    const [currentOrderNote, setCurrentOrderNote] = useState('');

    // Pop-up notification state
    const [notifications, setNotifications] = useState([]);

    // Delivery pricing state
    const [deliveryPricing, setDeliveryPricing] = useState({});
    const [freeShippingThreshold, setFreeShippingThreshold] = useState(2500);

    // Frame pricing state
    const [framePricing, setFramePricing] = useState({
        styles: [
            { id: "black", name: "Black Frame", price: 50 },
            { id: "white", name: "White Frame", price: 50 },
            { id: "wood", name: "Wood Frame", price: 75 },
            { id: "metal", name: "Metal Frame", price: 100 },
            { id: "none", name: "No Frame", price: 0 }
        ],
        sizes: [
            { id: "30x40", name: "30×40 cm", price: 0 },
            { id: "40x50", name: "40×50 cm", price: 25 },
            { id: "50x70", name: "50×70 cm", price: 50 },
            { id: "70x100", name: "70×100 cm", price: 100 }
        ]
    });

    // API Base URL - FIXED IP
    const API_BASE_URL = 'http://localhost:3000/api';

    // Get authentication token
    const getAuthToken = () => {
        const token = localStorage.getItem('token');
        if (!token) {
            addNotification('Please login to access admin features', 'error');
            navigate('/login');
            return null;
        }
        return token;
    };

    // Image URL helper function
    const getImageUrl = (url) => {
        if (!url) {
            return '/placeholder-poster.jpg';
        }
        if (url.startsWith('http')) {
            return url;
        }
        const serverUrl = 'http://localhost:3000';
        const cleanPath = url.startsWith('/') ? url : `/${url}`;
        return `${serverUrl}${cleanPath}`;
    };

    // Add a new notification
    const addNotification = (message, type = 'info') => {
        const id = Date.now();
        const notification = {
            id,
            message,
            type,
            timestamp: new Date()
        };
        setNotifications(prev => [notification, ...prev]);
        setTimeout(() => {
            removeNotification(id);
        }, 5000);
    };

    // Remove a notification
    const removeNotification = (id) => {
        setNotifications(prev => prev.filter(notification => notification.id !== id));
    };

    const showConfirmation = (message, callback) => {
        setConfirmMessage(message);
        setActionCallback(() => callback);
        setShowConfirmModal(true);
    };

    const handleConfirm = () => {
        if (actionCallback) {
            actionCallback();
        }
        setShowConfirmModal(false);
        setActionCallback(null);
    };

    const handleCancelConfirm = () => {
        setShowConfirmModal(false);
        setActionCallback(null);
    };

    const handlePosterClick = (posterId) => {
        navigate(`/poster/${posterId}`);
    };

    // Handle viewing full order note
    const handleViewOrderNote = (note) => {
        setCurrentOrderNote(note);
        setShowOrderNoteModal(true);
    };

    // Form state
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        price: '',
        discount_price: '',
        category_id: '',
        stock: '',
        image: null
    });

    // Calculate discount percentage
    const calculateDiscountPercentage = () => {
        if (!formData.price || !formData.discount_price) return 0;
        const original = parseFloat(formData.price);
        const discount = parseFloat(formData.discount_price);
        if (original <= 0 || discount >= original) return 0;
        return Math.round(((original - discount) / original) * 100);
    };

    // Calculate savings amount
    const calculateSavings = () => {
        if (!formData.price || !formData.discount_price) return 0;
        const original = parseFloat(formData.price);
        const discount = parseFloat(formData.discount_price);
        return original - discount;
    };

    // Notification component
    const Notification = ({ notification }) => {
        const getIcon = () => {
            switch (notification.type) {
                case 'success': return <FaCheckCircle size={20} />;
                case 'error': return <FaExclamationCircle size={20} />;
                default: return <FaInfo size={20} />;
            }
        };

        const getBackgroundColor = () => {
            switch (notification.type) {
                case 'success': return '#10b981';
                case 'error': return '#ef4444';
                default: return '#3b82f6';
            }
        };

        return (
            <div className="notification" style={{ backgroundColor: getBackgroundColor(), color: 'white' }}>
                <div className="notification-content">
                    {getIcon()}
                    <span>{notification.message}</span>
                </div>
                <button onClick={() => removeNotification(notification.id)} className="notification-close">
                    <FaTimes size={16} />
                </button>
            </div>
        );
    };

    // API Connection Test
    const testApiConnection = async () => {
        console.log('🔍 Testing API connection...');

        try {
            // Test public endpoints
            const healthResponse = await fetch(`${API_BASE_URL}/health`);
            console.log('✅ Health check:', healthResponse.status, healthResponse.ok);

            const postersResponse = await fetch(`${API_BASE_URL}/posters`);
            console.log('📋 Posters endpoint:', postersResponse.status, postersResponse.ok);

            const categoriesResponse = await fetch(`${API_BASE_URL}/categories`);
            console.log('📂 Categories endpoint:', categoriesResponse.status, categoriesResponse.ok);

            // Test with token
            const token = getAuthToken();
            console.log('🔑 Token present:', !!token);

            if (token) {
                const ordersResponse = await fetch(`${API_BASE_URL}/orders`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                console.log('📦 Orders endpoint (with auth):', ordersResponse.status, ordersResponse.ok);
            }

        } catch (error) {
            console.error('❌ API test failed:', error);
            addNotification('API connection test failed: ' + error.message, 'error');
        }
    };

    // Load delivery pricing on component mount
    useEffect(() => {
        loadDeliveryPricing();
        loadFramePricing();
        testApiConnection(); // Test connection on mount
    }, []);

    const loadDeliveryPricing = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/delivery-pricing`);
            if (response.ok) {
                const data = await response.json();
                setDeliveryPricing(data.pricing || {});
                setFreeShippingThreshold(data.freeShippingThreshold || 2500);
            } else {
                // Initialize with default prices
                const defaultPricing = {
                    'Cairo': 50, 'Giza': 50, 'Alexandria': 70, 'Qalyubia': 60,
                    'Port Said': 80, 'Suez': 80, 'Dakahlia': 70, 'Sharqia': 70,
                    'Monufia': 65, 'Gharbia': 65, 'Beheira': 75, 'Ismailia': 80,
                    'Faiyum': 90, 'Beni Suef': 100, 'Minya': 110, 'Asyut': 120,
                    'Sohag': 130, 'Qena': 140, 'Luxor': 150, 'Aswan': 160,
                    'Red Sea': 180, 'New Valley': 200, 'Matrouh': 190,
                    'North Sinai': 170, 'South Sinai': 170, 'Damietta': 75,
                    'Kafr El Sheikh': 70
                };
                setDeliveryPricing(defaultPricing);
            }
        } catch (error) {
            console.error('Error loading delivery pricing:', error);
            addNotification('Error loading delivery pricing', 'error');
        }
    };

    const loadFramePricing = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/frame-pricing`);
            if (response.ok) {
                const data = await response.json();
                setFramePricing(data);
            } else {
                console.warn('Frame pricing endpoint not available, using defaults');
                // Keep the default frame pricing
            }
        } catch (error) {
            console.error('Error loading frame pricing:', error);
            addNotification('Frame pricing endpoint not available', 'warning');
            // Don't show error for frame pricing, just use defaults
        }
    };

    const saveFramePricing = async () => {
        try {
            const token = getAuthToken();
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/admin/frame-pricing`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(framePricing)
            });

            if (response.ok) {
                addNotification('Frame pricing saved successfully!', 'success');
                setShowFramePricingModal(false);
            } else {
                const errorData = await response.json();
                addNotification('Error saving frame pricing: ' + (errorData.message || 'Unknown error'), 'error');
            }
        } catch (error) {
            console.error('Error saving frame pricing:', error);
            addNotification('Error: Frame pricing endpoint not configured on server', 'error');
        }
    };

    const saveDeliveryPricing = async () => {
        try {
            const token = getAuthToken();
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/admin/delivery-pricing`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    pricing: deliveryPricing,
                    freeShippingThreshold: freeShippingThreshold
                })
            });

            if (response.ok) {
                addNotification('Delivery pricing saved successfully!', 'success');
                setShowDeliveryModal(false);
            } else {
                addNotification('Error saving delivery pricing', 'error');
            }
        } catch (error) {
            console.error('Error saving delivery pricing:', error);
            addNotification('Error saving delivery pricing: ' + error.message, 'error');
        }
    };

    const handleDeliveryPriceChange = (governorate, price) => {
        setDeliveryPricing(prev => ({
            ...prev,
            [governorate]: parseInt(price) || 0
        }));
    };

    const handleFrameStylePriceChange = (index, price) => {
        const updatedStyles = [...framePricing.styles];
        updatedStyles[index].price = parseInt(price) || 0;
        setFramePricing(prev => ({
            ...prev,
            styles: updatedStyles
        }));
    };

    const handleFrameSizePriceChange = (index, price) => {
        const updatedSizes = [...framePricing.sizes];
        updatedSizes[index].price = parseInt(price) || 0;
        setFramePricing(prev => ({
            ...prev,
            sizes: updatedSizes
        }));
    };

    const fetchOrderItems = async (orderId) => {
        setLoadingOrderItems(prev => ({...prev, [orderId]: true}));
        try {
            const token = getAuthToken();
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/orders/${orderId}/items`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const items = await response.json();
                setOrderItems(prev => ({...prev, [orderId]: items}));
            } else {
                throw new Error(`Failed to fetch order items: ${response.status}`);
            }
        } catch (error) {
            console.error('Error fetching order items:', error);
            addNotification('Error loading order details: ' + error.message, 'error');
        } finally {
            setLoadingOrderItems(prev => ({...prev, [orderId]: false}));
        }
    };

    const handleViewOrder = async (order) => {
        setSelectedOrder(order);
        setShowOrderModal(true);
        if (!orderItems[order.id]) {
            await fetchOrderItems(order.id);
        }
    };

    const getStatusColor = (status) => {
        const colors = {
            'processing': '#3b82f6', 'paid': '#10b981', 'pending': '#f59e0b',
            'shipped': '#8b5cf6', 'delivered': '#10b981', 'cancelled': '#ef4444'
        };
        return colors[status] || '#6b7280';
    };

    const getStatusText = (status) => {
        const texts = {
            'processing': 'Processing', 'paid': 'Paid', 'pending': 'Pending',
            'shipped': 'Shipped', 'delivered': 'Delivered', 'cancelled': 'Cancelled'
        };
        return texts[status] || status;
    };

    // Fetch categories on component mount
    useEffect(() => {
        fetchCategories();
    }, []);

    // Fetch data based on active tab
    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const fetchCategories = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/categories`);
            if (response.ok) {
                const data = await response.json();
                setCategories(data);
            } else {
                throw new Error(`HTTP ${response.status}`);
            }
        } catch (error) {
            console.error('Error fetching categories:', error);
            addNotification('Error fetching categories: ' + error.message, 'error');
        }
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'posters') {
                console.log('🔄 Fetching posters...');

                // Test multiple approaches
                const endpoints = [
                    `${API_BASE_URL}/posters`,
                    `${API_BASE_URL}/debug/posters`
                ];

                let success = false;

                for (const endpoint of endpoints) {
                    try {
                        console.log(`🔍 Trying: ${endpoint}`);
                        const response = await fetch(endpoint);
                        console.log(`📊 Response status: ${response.status}`);

                        if (response.ok) {
                            const data = await response.json();
                            console.log(`✅ Success with: ${endpoint}`, data);

                            // Handle different response formats
                            if (Array.isArray(data)) {
                                setPosters(data);
                            } else if (data.posters) {
                                setPosters(data.posters);
                            } else if (data.results) {
                                setPosters(data.results);
                            } else {
                                setPosters([]);
                            }

                            success = true;
                            break;
                        } else {
                            console.log(`❌ Failed: ${endpoint} - ${response.status} ${response.statusText}`);

                            // If it's a 401, try with auth token
                            if (response.status === 401) {
                                const token = getAuthToken();
                                if (token) {
                                    console.log('🔄 Retrying with authentication token...');
                                    const authResponse = await fetch(endpoint, {
                                        headers: { 'Authorization': `Bearer ${token}` }
                                    });

                                    if (authResponse.ok) {
                                        const authData = await authResponse.json();
                                        console.log('✅ Success with authentication');

                                        if (Array.isArray(authData)) {
                                            setPosters(authData);
                                        } else {
                                            setPosters(authData.posters || authData.results || []);
                                        }

                                        success = true;
                                        break;
                                    }
                                }
                            }
                        }
                    } catch (error) {
                        console.log(`💥 Error with ${endpoint}:`, error.message);
                    }
                }

                if (!success) {
                    throw new Error(`Could not load posters. All endpoints failed. Check browser console for details.`);
                }

            } else if (activeTab === 'orders') {
                const token = getAuthToken();
                if (!token) return;

                const response = await fetch(`${API_BASE_URL}/orders`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });

                if (response.ok) {
                    const data = await response.json();
                    console.log('📦 Orders received from backend:', data);
                    setOrders(data);
                } else {
                    throw new Error(`Orders: ${response.status} ${response.statusText}`);
                }
            }
        } catch (error) {
            console.error('❌ Error fetching data:', error);
            addNotification('Error: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleAddPoster = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = getAuthToken();
            if (!token) return;

            const formDataToSend = new FormData();
            formDataToSend.append('title', formData.title);
            formDataToSend.append('description', formData.description);
            formDataToSend.append('price', parseFloat(formData.price));
            if (formData.discount_price && formData.discount_price !== '') {
                formDataToSend.append('discount_price', parseFloat(formData.discount_price));
            }
            formDataToSend.append('category_id', formData.category_id || null);
            formDataToSend.append('stock', parseInt(formData.stock));
            if (formData.image) formDataToSend.append('image', formData.image);

            const response = await fetch(`${API_BASE_URL}/admin/posters`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formDataToSend
            });

            if (response.ok) {
                setShowAddModal(false);
                setFormData({title: '', description: '', price: '', discount_price: '', category_id: '', stock: '', image: null});
                fetchData();
                addNotification('Poster added successfully!', 'success');
            } else {
                const result = await response.json();
                addNotification('Error adding poster: ' + result.message, 'error');
            }
        } catch (error) {
            console.error('Network error:', error);
            addNotification('Network error: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleEditPoster = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = getAuthToken();
            if (!token) return;

            const updateData = {
                title: formData.title,
                description: formData.description,
                price: parseFloat(formData.price),
                category_id: formData.category_id || null,
                stock: parseInt(formData.stock)
            };
            if (formData.discount_price && formData.discount_price !== '') {
                updateData.discount_price = parseFloat(formData.discount_price);
            }

            const response = await fetch(`${API_BASE_URL}/admin/posters/${editingPoster.id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updateData)
            });

            if (response.ok) {
                setEditingPoster(null);
                setFormData({title: '', description: '', price: '', discount_price: '', category_id: '', stock: '', image: null});
                fetchData();
                addNotification('Poster updated successfully!', 'success');
            } else {
                const result = await response.json();
                addNotification('Error updating poster: ' + result.message, 'error');
            }
        } catch (error) {
            console.error('Error editing poster:', error);
            addNotification('Error editing poster: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePoster = async (posterId) => {
        showConfirmation(
            'Are you sure you want to permanently delete this poster? This action cannot be undone.',
            async () => {
                try {
                    const token = getAuthToken();
                    if (!token) return;

                    const response = await fetch(`${API_BASE_URL}/admin/posters/${posterId}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });

                    if (response.ok) {
                        setPosters(prevPosters => prevPosters.filter(poster => poster.id !== posterId));
                        addNotification('Poster deleted successfully!', 'success');
                    } else {
                        const result = await response.json();
                        addNotification('Error deleting poster: ' + result.message, 'error');
                    }
                } catch (error) {
                    console.error('Error deleting poster:', error);
                    addNotification('Error deleting poster: ' + error.message, 'error');
                }
            }
        );
    };

    const handleAddCategory = async (e) => {
        e.preventDefault();
        if (!newCategory.trim()) {
            addNotification('Please enter a category name', 'error');
            return;
        }
        try {
            const token = getAuthToken();
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/admin/category`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({name: newCategory})
            });

            if (response.ok) {
                setNewCategory('');
                setShowCategoryModal(false);
                fetchCategories();
                addNotification('Category added successfully!', 'success');
            } else {
                const result = await response.json();
                addNotification('Error adding category: ' + result.message, 'error');
            }
        } catch (error) {
            console.error('Error adding category:', error);
            addNotification('Error adding category: ' + error.message, 'error');
        }
    };

    const handleDeleteCategory = async (categoryId) => {
        showConfirmation(
            'Are you sure you want to delete this category?',
            async () => {
                try {
                    const token = getAuthToken();
                    if (!token) return;

                    const response = await fetch(`${API_BASE_URL}/admin/category/${categoryId}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });

                    if (response.ok) {
                        fetchCategories();
                        addNotification('Category deleted successfully!', 'success');
                    } else {
                        const result = await response.json();
                        addNotification('Error deleting category: ' + result.message, 'error');
                    }
                } catch (error) {
                    console.error('Error deleting category:', error);
                    addNotification('Error deleting category: ' + error.message, 'error');
                }
            }
        );
    };

    const handleUpdateOrderStatus = async (orderId, newStatus) => {
        try {
            const token = getAuthToken();
            if (!token) return;

            const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({status: newStatus})
            });

            if (response.ok) {
                fetchData();
                addNotification('Order status updated successfully!', 'success');
            } else {
                const result = await response.json();
                addNotification('Error updating order: ' + result.message, 'error');
            }
        } catch (error) {
            console.error('Error updating order:', error);
            addNotification('Error updating order: ' + error.message, 'error');
        }
    };

    const openEditModal = (poster) => {
        setEditingPoster(poster);
        setFormData({
            title: poster.title,
            description: poster.description || '',
            price: poster.price,
            discount_price: poster.discount_price || '',
            category_id: poster.category_id || '',
            stock: poster.stock || 0,
            image: null
        });
    };

    const resetForm = () => {
        setFormData({title: '', description: '', price: '', discount_price: '', category_id: '', stock: '', image: null});
        setEditingPoster(null);
        setShowAddModal(false);
    };

    // Egypt governorates list
    const egyptGovernorates = [
        'Cairo', 'Alexandria', 'Giza', 'Qalyubia', 'Port Said', 'Suez',
        'Dakahlia', 'Sharqia', 'Monufia', 'Gharbia', 'Beheira', 'Ismailia',
        'Faiyum', 'Beni Suef', 'Minya', 'Asyut', 'Sohag', 'Qena',
        'Luxor', 'Aswan', 'Red Sea', 'New Valley', 'Matrouh',
        'North Sinai', 'South Sinai', 'Damietta', 'Kafr El Sheikh'
    ].sort();

    return (
        <div className="admin-dashboard">
            {/* Notification Container */}
            <div className="notifications-container">
                {notifications.map(notification => (
                    <Notification key={notification.id} notification={notification} />
                ))}
            </div>

            {/* Header */}
            <div className="admin-header">
                <div className="admin-header-content">
                    <h1>FLXR <span className="studios">studios</span> Admin</h1>
                    <div className="admin-actions">
                        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                            <FaPlus size={16}/> Add Poster
                        </button>
                        <button className="btn btn-secondary" onClick={() => setShowDeliveryModal(true)}>
                            <FaTruck size={16}/> Delivery Pricing
                        </button>
                        <button className="btn btn-secondary" onClick={() => setShowFramePricingModal(true)}>
                            <FaCog size={16}/> Frame Pricing
                        </button>
                        <button className="btn btn-outline" onClick={testApiConnection} title="Test API Connection">
                            <FaInfo size={16}/> Test Connection
                        </button>
                    </div>
                </div>
            </div>

            <div className="admin-container">
                {/* Sidebar */}
                <div className="admin-sidebar">
                    <nav className="admin-nav">
                        <button className={`nav-item1 ${activeTab === 'posters' ? 'active' : ''}`} onClick={() => setActiveTab('posters')}>
                            <FaBox size={20}/> Posters
                        </button>
                        <button className={`nav-item1 ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>
                            <FaShoppingCart size={20}/> Orders
                        </button>
                        <button className={`nav-item1 ${activeTab === 'categories' ? 'active' : ''}`} onClick={() => setActiveTab('categories')}>
                            <FaUsers size={20}/> Categories
                        </button>
                    </nav>
                </div>

                {/* Main Content */}
                <div className="admin-main">
                    {loading ? (
                        <div className="loading">Loading...</div>
                    ) : (
                        <>
                            {/* Posters Management */}
                            {activeTab === 'posters' && (
                                <div className="tab-content">
                                    <div className="section-header">
                                        <h2>Posters Management</h2>
                                        <p>Manage your poster collection</p>
                                    </div>
                                    {posters.length === 0 ? (
                                        <div className="no-posters">
                                            <p>No posters found. Add your first poster!</p>
                                            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                                                <FaPlus size={16}/> Add Your First Poster
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="posters-grid">
                                            {posters.map(poster => (
                                                <div key={poster.id} className="poster-card">
                                                    <div className="poster-clickable-area" onClick={() => handlePosterClick(poster.id)}>
                                                        <div className="poster-image1">
                                                            <img src={getImageUrl(poster.image_url)} alt={poster.title}/>
                                                            {poster.discount_price && poster.discount_price < poster.price && (
                                                                <div className="discount-badge">
                                                                    -{Math.round(((poster.price - poster.discount_price) / poster.price) * 100)}%
                                                                </div>
                                                            )}
                                                            <div className="poster-view-overlay">
                                                                <FaExternalLinkAlt size={24} />
                                                                <span>View Details</span>
                                                            </div>
                                                        </div>
                                                        <div className="poster-info">
                                                            <h3>{poster.title}</h3>
                                                            <p className="poster-category1">{poster.category_name || 'Uncategorized'}</p>
                                                            <div className="price-container">
                                                                {poster.discount_price && poster.discount_price < poster.price ? (
                                                                    <>
                                                                        <span className="original-price">LE {poster.price}</span>
                                                                        <span className="discount-price">LE {poster.discount_price}</span>
                                                                    </>
                                                                ) : (
                                                                    <span className="regular-price">LE {poster.price}</span>
                                                                )}
                                                            </div>
                                                            <p className="poster-stock">Stock: {poster.stock}</p>
                                                        </div>
                                                    </div>
                                                    <div className="poster-actions">
                                                        <button className="btn-icon edit" onClick={(e) => { e.stopPropagation(); openEditModal(poster); }} title="Edit Poster">
                                                            <FaEdit size={16}/>
                                                        </button>
                                                        <button className="btn-icon delete" onClick={(e) => { e.stopPropagation(); handleDeletePoster(poster.id); }} title="Delete Poster">
                                                            <FaTrash size={16}/>
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Orders Management - UPDATED FOR customer_comment */}
                            {activeTab === 'orders' && (
                                <div className="tab-content">
                                    <div className="section-header">
                                        <h2>Orders Management</h2>
                                        <p>View and manage customer orders</p>
                                    </div>
                                    {orders.length === 0 ? (
                                        <div className="no-orders">
                                            <p>No orders found yet.</p>
                                        </div>
                                    ) : (
                                        <div className="orders-table">
                                            <table>
                                                <thead>
                                                    <tr>
                                                        <th>Order ID</th>
                                                        <th>Customer</th>
                                                        <th>Date</th>
                                                        <th>Total</th>
                                                        <th>Order Note</th>
                                                        <th>Status</th>
                                                        <th>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {orders.map(order => (
                                                        <tr key={order.id}>
                                                            <td>#{order.id}</td>
                                                            <td>{order.username || 'Guest'}</td>
                                                            <td>{new Date(order.created_at).toLocaleDateString()}</td>
                                                            <td>LE {order.total}</td>
                                                            <td className="order-note-cell">
                                                                {order.customer_comment ? (
                                                                    <div className="order-note-preview">
                                                                        <span className="note-text" title={order.customer_comment}>
                                                                            {order.customer_comment.length > 50
                                                                                ? `${order.customer_comment.substring(0, 50)}...`
                                                                                : order.customer_comment
                                                                            }
                                                                        </span>
                                                                        {order.customer_comment.length > 50 && (
                                                                            <button
                                                                                className="view-full-note-btn"
                                                                                onClick={() => handleViewOrderNote(order.customer_comment)}
                                                                                title="View full note"
                                                                            >
                                                                                <FaEye size={12} />
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <span className="no-note">No note</span>
                                                                )}
                                                            </td>
                                                            <td>
                                                                <select value={order.status} onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)} className={`status-select ${order.status}`}>
                                                                    <option value="pending">Pending</option>
                                                                    <option value="processing">Processing</option>
                                                                    <option value="shipped">Shipped</option>
                                                                    <option value="delivered">Delivered</option>
                                                                    <option value="cancelled">Cancelled</option>
                                                                </select>
                                                            </td>
                                                            <td>
                                                                <button className="btn-icon view" onClick={() => handleViewOrder(order)}>
                                                                    <FaEye size={16}/>
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Categories Management */}
                            {activeTab === 'categories' && (
                                <div className="tab-content">
                                    <div className="section-header">
                                        <h2>Categories Management</h2>
                                        <button className="add-category" onClick={() => setShowCategoryModal(true)}>
                                            <FaPlus size={16}/> Add Category
                                        </button>
                                    </div>
                                    <div className="admin-categories-grid">
                                        {categories.map(category => (
                                            <div key={category.id} className="admin-category-card">
                                                <h3>{category.name}</h3>
                                                <div className="admin-category-stats">
                                                    <div className="admin-category-actions">
                                                        <button className="btn-icon delete" onClick={() => handleDeleteCategory(category.id)}>
                                                            <FaTrash size={16}/>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Delivery Pricing Modal */}
            {showDeliveryModal && (
                <div className="modal-overlay">
                    <div className="modal-content delivery-pricing-modal">
                        <div className="modal-header">
                            <h3>Delivery Pricing</h3>
                            <button className="close-btn" onClick={() => setShowDeliveryModal(false)}>
                                <FaTimes size={20}/>
                            </button>
                        </div>
                        <div className="delivery-pricing-content">
                            <div className="free-shipping-section">
                                <h4>Free Shipping Threshold</h4>
                                <div className="form-group">
                                    <label>Free Shipping Above (LE)</label>
                                    <input
                                        type="number"
                                        value={freeShippingThreshold}
                                        onChange={(e) => setFreeShippingThreshold(parseInt(e.target.value) || 0)}
                                        min="0"
                                        step="100"
                                    />
                                </div>
                            </div>
                            <div className="governorate-pricing-section">
                                <h4>Governorate Delivery Prices</h4>
                                <div className="governorate-pricing-grid">
                                    {egyptGovernorates.map(governorate => (
                                        <div key={governorate} className="governorate-price-item">
                                            <label>{governorate}</label>
                                            <input
                                                type="number"
                                                value={deliveryPricing[governorate] || 0}
                                                onChange={(e) => handleDeliveryPriceChange(governorate, e.target.value)}
                                                min="0"
                                                step="10"
                                            />
                                            <span>LE</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-outline" onClick={() => setShowDeliveryModal(false)}>
                                    Cancel
                                </button>
                                <button type="button" className="btn btn-primary" onClick={saveDeliveryPricing}>
                                    Save Delivery Pricing
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Frame Pricing Modal */}
            {showFramePricingModal && (
                <div className="modal-overlay">
                    <div className="modal-content frame-pricing-modal">
                        <div className="modal-header">
                            <h3>Frame Pricing</h3>
                            <button className="close-btn" onClick={() => setShowFramePricingModal(false)}>
                                <FaTimes size={20}/>
                            </button>
                        </div>
                        <div className="frame-pricing-content">
                            <div className="frame-styles-section">
                                <h4>Frame Styles</h4>
                                <div className="frame-pricing-grid">
                                    {framePricing.styles.map((style, index) => (
                                        <div key={style.id} className="frame-price-item">
                                            <label>{style.name}</label>
                                            <input
                                                type="number"
                                                value={style.price}
                                                onChange={(e) => handleFrameStylePriceChange(index, e.target.value)}
                                                min="0"
                                                step="5"
                                            />
                                            <span>LE</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="frame-sizes-section">
                                <h4>Frame Sizes</h4>
                                <div className="frame-pricing-grid">
                                    {framePricing.sizes.map((size, index) => (
                                        <div key={size.id} className="frame-price-item">
                                            <label>{size.name}</label>
                                            <input
                                                type="number"
                                                value={size.price}
                                                onChange={(e) => handleFrameSizePriceChange(index, e.target.value)}
                                                min="0"
                                                step="5"
                                            />
                                            <span>LE</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-outline" onClick={() => setShowFramePricingModal(false)}>
                                    Cancel
                                </button>
                                <button type="button" className="btn btn-primary" onClick={saveFramePricing}>
                                    Save Frame Pricing
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Order Note Modal */}
            {showOrderNoteModal && (
                <div className="modal-overlay">
                    <div className="modal-content order-note-modal">
                        <div className="modal-header">
                            <h3>
                                <FaStickyNote size={20} style={{ marginRight: '8px' }} />
                                Order Note
                            </h3>
                            <button className="close-btn" onClick={() => setShowOrderNoteModal(false)}>
                                <FaTimes size={20}/>
                            </button>
                        </div>
                        <div className="order-note-modal-content">
                            <div className="order-note-text">
                                {currentOrderNote}
                            </div>
                            <div className="modal-actions">
                                <button
                                    className="btn btn-primary"
                                    onClick={() => setShowOrderNoteModal(false)}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit Poster Modal */}
            {(showAddModal || editingPoster) && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>{editingPoster ? 'Edit Poster' : 'Add New Poster'}</h3>
                            <button className="close-btn" onClick={resetForm}>
                                <FaTimes size={20}/>
                            </button>
                        </div>
                        <form onSubmit={editingPoster ? handleEditPoster : handleAddPoster}>
                            <div className="form-group">
                                <label>Title *</label>
                                <input type="text" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} required />
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows="3" />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Original Price (LE) *</label>
                                    <input type="number" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} required min="0" step="0.01" />
                                </div>
                                <div className="form-group">
                                    <label>Discount Price (LE)</label>
                                    <input type="number" value={formData.discount_price} onChange={(e) => setFormData({...formData, discount_price: e.target.value})} min="0" step="0.01" placeholder="Optional" />
                                </div>
                            </div>
                            {formData.price && formData.discount_price && formData.discount_price < formData.price && (
                                <div className="discount-info">
                                    <div className="discount-stats">
                                        <div className="discount-stat">
                                            <FaTag size={14} />
                                            <span>Discount: {calculateDiscountPercentage()}% OFF</span>
                                        </div>
                                        <div className="discount-stat">
                                            <FaPercent size={14} />
                                            <span>Savings: LE {calculateSavings().toFixed(2)}</span>
                                        </div>
                                    </div>
                                    <div className="price-preview">
                                        <span className="original-price-preview">LE {formData.price}</span>
                                        <span className="final-price-preview">LE {formData.discount_price}</span>
                                    </div>
                                </div>
                            )}
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Stock *</label>
                                    <input type="number" value={formData.stock} onChange={(e) => setFormData({...formData, stock: e.target.value})} required min="0" />
                                </div>
                                <div className="form-group">
                                    <label>Category</label>
                                    <select value={formData.category_id} onChange={(e) => setFormData({...formData, category_id: e.target.value})}>
                                        <option value="">Select Category</option>
                                        {categories.map(category => (
                                            <option key={category.id} value={category.id}>{category.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            {!editingPoster && (
                                <div className="form-group">
                                    <label>Image *</label>
                                    <input type="file" accept="image/*" onChange={(e) => setFormData({...formData, image: e.target.files[0]})} required={!editingPoster} />
                                </div>
                            )}
                            <div className="modal-actions">
                                <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={loading}>
                                    {loading ? 'Saving...' : (editingPoster ? 'Update Poster' : 'Add Poster')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Add Category Modal */}
            {showCategoryModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>Add New Category</h3>
                            <button className="close-btn" onClick={() => setShowCategoryModal(false)}>
                                <FaTimes size={20}/>
                            </button>
                        </div>
                        <form onSubmit={handleAddCategory}>
                            <div className="form-group">
                                <label>Category Name *</label>
                                <input type="text" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} required placeholder="Enter category name" />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-outline" onClick={() => setShowCategoryModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Add Category</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Confirmation Modal */}
            {showConfirmModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>Confirm Action</h3>
                            <button className="close-btn" onClick={handleCancelConfirm}>
                                <FaTimes size={20}/>
                            </button>
                        </div>
                        <div style={{ padding: '24px', textAlign: 'center' }}>
                            <FaExclamationCircle size={48} color="#f59e0b" style={{ marginBottom: '16px' }} />
                            <p style={{ fontSize: '16px', color: '#333', marginBottom: '24px', lineHeight: '1.5' }}>
                                {confirmMessage}
                            </p>
                            <div className="modal-actions">
                                <button className="btn btn-outline" onClick={handleCancelConfirm}>Cancel</button>
                                <button className="btn btn-primary" onClick={handleConfirm} style={{ backgroundColor: '#ef4444', borderColor: '#ef4444' }}>
                                    Confirm
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Order Details Modal - UPDATED FOR customer_comment */}
            {showOrderModal && selectedOrder && (
                <div className="modal-overlay">
                    <div className="modal-content order-details-modal">
                        <div className="modal-header">
                            <h3>Order Details - #{selectedOrder.id}</h3>
                            <button className="close-btn" onClick={() => setShowOrderModal(false)}>
                                <FaTimes size={20}/>
                            </button>
                        </div>
                        <div className="order-modal-content">
                            {/* Order Summary */}
                            <div className="order-summary-section">
                                <h4>Order Summary</h4>
                                <div className="order-summary-grid">
                                    <div className="summary-item">
                                        <label><FaUser size={14} /> Customer:</label>
                                        <span>{selectedOrder.username || 'Guest'}</span>
                                    </div>
                                    <div className="summary-item">
                                        <label><FaEnvelope size={14} /> Email:</label>
                                        <span>{selectedOrder.email || 'No email'}</span>
                                    </div>
                                    <div className="summary-item">
                                        <label>Order Date:</label>
                                        <span>{new Date(selectedOrder.created_at).toLocaleString()}</span>
                                    </div>
                                    <div className="summary-item">
                                        <label>Total Amount:</label>
                                        <span className="total-amount">LE {selectedOrder.total}</span>
                                    </div>
                                    <div className="summary-item">
                                        <label>Status:</label>
                                        <span className="status-badge" style={{ backgroundColor: getStatusColor(selectedOrder.status), color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '500' }}>
                                            {getStatusText(selectedOrder.status)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Order Note Section - UPDATED FOR customer_comment */}
                            {selectedOrder.customer_comment && (
                                <div className="order-note-section">
                                    <h4>
                                        <FaStickyNote size={16} style={{ marginRight: '8px' }} />
                                        Order Note
                                    </h4>
                                    <div className="order-note-content">
                                        <p>{selectedOrder.customer_comment}</p>
                                    </div>
                                </div>
                            )}

                            {/* Customer Information */}
                            <div className="customer-info-section">
                                <h4>Customer Information</h4>
                                <div className="customer-info-grid">
                                    {selectedOrder.customer_name && selectedOrder.customer_name !== 'Not provided' && (
                                        <div className="customer-info-item">
                                            <FaUser size={14} />
                                            <div>
                                                <label>Full Name:</label>
                                                <span>{selectedOrder.customer_name}</span>
                                            </div>
                                        </div>
                                    )}
                                    {selectedOrder.customer_phone && selectedOrder.customer_phone !== 'Not provided' && (
                                        <div className="customer-info-item">
                                            <FaPhone size={14} />
                                            <div>
                                                <label>Phone:</label>
                                                <span>{selectedOrder.customer_phone}</span>
                                            </div>
                                        </div>
                                    )}
                                    {selectedOrder.customer_email && selectedOrder.customer_email !== 'Not provided' && (
                                        <div className="customer-info-item">
                                            <FaEnvelope size={14} />
                                            <div>
                                                <label>Email:</label>
                                                <span>{selectedOrder.customer_email}</span>
                                            </div>
                                        </div>
                                    )}
                                    {selectedOrder.customer_governorate && selectedOrder.customer_governorate !== 'Not provided' && (
                                        <div className="customer-info-item">
                                            <FaMapMarkerAlt size={14} />
                                            <div>
                                                <label>Governorate:</label>
                                                <span>{selectedOrder.customer_governorate}</span>
                                            </div>
                                        </div>
                                    )}
                                    {selectedOrder.customer_city && selectedOrder.customer_city !== 'Not provided' && (
                                        <div className="customer-info-item">
                                            <FaMapMarkerAlt size={14} />
                                            <div>
                                                <label>City:</label>
                                                <span>{selectedOrder.customer_city}</span>
                                            </div>
                                        </div>
                                    )}
                                    {selectedOrder.customer_address && selectedOrder.customer_address !== 'Not provided' && (
                                        <div className="customer-info-item full-width">
                                            <FaMapMarkerAlt size={14} />
                                            <div>
                                                <label>Address:</label>
                                                <span className="address-text">{selectedOrder.customer_address}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Order Items */}
                            <div className="order-items-section">
                                <h4>Order Items</h4>
                                {loadingOrderItems[selectedOrder.id] ? (
                                    <div className="loading-items">Loading items...</div>
                                ) : orderItems[selectedOrder.id] ? (
                                    <div className="order-items-list">
                                        {orderItems[selectedOrder.id].map(item => (
                                            <div key={item.id} className="order-item">
                                                <img src={getImageUrl(item.image_url)} alt={item.poster_title} className="item-image" onError={(e) => { e.target.src = '/placeholder-poster.jpg'; }} />
                                                <div className="item-info">
                                                    <h5>{item.poster_title || 'Unknown Poster'}</h5>
                                                    <div className="item-details">
                                                        <div className="item-detail-row">
                                                            <span className="detail-label">Quantity:</span>
                                                            <span className="detail-value">{item.quantity}</span>
                                                        </div>
                                                        <div className="item-detail-row">
                                                            <span className="detail-label">Unit Price:</span>
                                                            <span className="detail-value">LE {Number(item.price).toFixed(2)}</span>
                                                        </div>
                                                        {item.frame_style && (
                                                            <div className="item-detail-row frame-detail">
                                                                <span className="detail-label"><FaPalette size={12} /> Frame Style:</span>
                                                                <span className="detail-value frame-value">{item.frame_style}</span>
                                                            </div>
                                                        )}
                                                        {item.frame_size && (
                                                            <div className="item-detail-row frame-detail">
                                                                <span className="detail-label"><FaRuler size={12} /> Frame Size:</span>
                                                                <span className="detail-value frame-value">{item.frame_size}</span>
                                                            </div>
                                                        )}
                                                        <div className="item-detail-row total-row">
                                                            <span className="detail-label">Item Total:</span>
                                                            <span className="detail-value total-value">LE {(item.quantity * item.price).toFixed(2)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="no-items">No items found for this order.</div>
                                )}
                            </div>

                            {/* Order Actions */}
                            <div className="order-actions-section">
                                <h4>Update Order Status</h4>
                                <div className="status-update-container">
                                    <select value={selectedOrder.status} onChange={(e) => handleUpdateOrderStatus(selectedOrder.id, e.target.value)} className="status-select">
                                        <option value="pending">Pending</option>
                                        <option value="processing">Processing</option>
                                        <option value="shipped">Shipped</option>
                                        <option value="delivered">Delivered</option>
                                        <option value="cancelled">Cancelled</option>
                                    </select>
                                    <span className="status-help">Select new status and it will update automatically</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;