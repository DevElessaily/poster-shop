-- Delivery Pricing Table
CREATE TABLE delivery_pricing (
    id SERIAL PRIMARY KEY,
    governorate VARCHAR(100) NOT NULL UNIQUE,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Free Shipping Threshold Table
CREATE TABLE shipping_settings (
    id SERIAL PRIMARY KEY,
    free_shipping_threshold DECIMAL(10,2) NOT NULL DEFAULT 2500,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Frame Styles Pricing Table
CREATE TABLE frame_styles_pricing (
    id SERIAL PRIMARY KEY,
    frame_id VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Frame Sizes Pricing Table
CREATE TABLE frame_sizes_pricing (
    id SERIAL PRIMARY KEY,
    size_id VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);