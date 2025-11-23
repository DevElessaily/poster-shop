// controllers/deliveryPricingController.js - FIXED VERSION
import pool from '../config/db.js';

export async function getDeliveryPricing(req, res) {
    try {
        // Check if delivery_pricing table exists
        const tableCheck = await pool.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables
                WHERE table_name = 'delivery_pricing'
            );
        `);

        if (!tableCheck.rows[0].exists) {
            // Return default pricing if table doesn't exist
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

            return res.json({
                pricing: defaultPricing,
                freeShippingThreshold: 2500
            });
        }

        // If table exists, try to get data
        const [pricingResult, settingsResult] = await Promise.all([
            pool.query('SELECT governorate, price FROM delivery_pricing ORDER BY governorate'),
            pool.query(`SELECT EXISTS (
                SELECT FROM information_schema.tables
                WHERE table_name = 'shipping_settings'
            ) as settings_exists`)
        ]);

        const pricing = {};
        pricingResult.rows.forEach(row => {
            pricing[row.governorate] = parseFloat(row.price);
        });

        // Use default threshold if settings table doesn't exist
        let freeShippingThreshold = 2500;
        if (settingsResult.rows[0]?.settings_exists) {
            const thresholdResult = await pool.query('SELECT free_shipping_threshold FROM shipping_settings ORDER BY id DESC LIMIT 1');
            freeShippingThreshold = thresholdResult.rows[0]?.free_shipping_threshold || 2500;
        }

        res.json({
            pricing,
            freeShippingThreshold: parseFloat(freeShippingThreshold)
        });
    } catch (error) {
        console.error('Error fetching delivery pricing:', error);

        // Return default pricing on any error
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

        res.json({
            pricing: defaultPricing,
            freeShippingThreshold: 2500
        });
    }
}

export async function updateDeliveryPricing(req, res) {
    const client = await pool.connect();
    try {
        const { pricing, freeShippingThreshold } = req.body;

        await client.query('BEGIN');

        // Check if tables exist, create them if they don't
        await client.query(`
            CREATE TABLE IF NOT EXISTS delivery_pricing (
                governorate VARCHAR(100) PRIMARY KEY,
                price DECIMAL(10,2) NOT NULL DEFAULT 0,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS shipping_settings (
                id SERIAL PRIMARY KEY,
                free_shipping_threshold DECIMAL(10,2) NOT NULL DEFAULT 2500,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Update delivery pricing for each governorate
        for (const [governorate, price] of Object.entries(pricing)) {
            await client.query(
                `INSERT INTO delivery_pricing (governorate, price, updated_at)
                 VALUES ($1, $2, CURRENT_TIMESTAMP)
                 ON CONFLICT (governorate)
                 DO UPDATE SET price = $2, updated_at = CURRENT_TIMESTAMP`,
                [governorate, price]
            );
        }

        // Update shipping settings
        await client.query(
            `INSERT INTO shipping_settings (free_shipping_threshold, updated_at)
             VALUES ($1, CURRENT_TIMESTAMP)
             ON CONFLICT (id)
             DO UPDATE SET free_shipping_threshold = $1, updated_at = CURRENT_TIMESTAMP`,
            [freeShippingThreshold]
        );

        await client.query('COMMIT');

        res.json({
            message: 'Delivery pricing saved successfully!',
            pricing,
            freeShippingThreshold
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error updating delivery pricing:', error);
        res.status(500).json({ message: 'Error saving delivery pricing' });
    } finally {
        client.release();
    }
}