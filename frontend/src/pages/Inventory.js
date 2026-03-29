import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, Sparkle, Check } from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

const API = process.env.REACT_APP_BACKEND_URL;

const itemTypeIcons = {
  frame: '🖼️',
  badge: '🏅',
  effect: '✨',
  background: '🎨',
  cursor: '🖱️',
};

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      const { data } = await axios.get(`${API}/api/inventory`, { withCredentials: true });
      setItems(data);
    } catch (error) {
      toast.error('Failed to fetch inventory');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = filter === 'all' 
    ? items 
    : items.filter(item => item.type === filter);

  const itemTypes = ['all', ...new Set(items.map(item => item.type))];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-outfit font-bold text-zinc-50">Inventory</h1>
        <p className="text-zinc-400 mt-1">Manage your items and decorations.</p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {itemTypes.map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === type
                ? 'bg-violet-600 text-white'
                : 'bg-zinc-800/50 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
            }`}
            data-testid={`filter-${type}`}
          >
            {type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>

      {/* Items Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800/50 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-zinc-800/50 flex items-center justify-center mx-auto mb-4">
            <Package size={32} className="text-zinc-500" />
          </div>
          <h3 className="text-lg font-outfit font-semibold text-zinc-300 mb-2">No items yet</h3>
          <p className="text-zinc-500 mb-4">Earn or purchase items to customize your profile.</p>
          <Button className="btn-primary" data-testid="browse-shop-btn">
            Browse Shop
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`bg-zinc-900/50 backdrop-blur-xl border rounded-2xl p-4 card-interactive relative ${
                item.equipped ? 'border-violet-500' : 'border-zinc-800/50'
              }`}
              data-testid={`inventory-item-${item.id}`}
            >
              {item.equipped && (
                <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-violet-500 flex items-center justify-center">
                  <Check size={14} weight="bold" className="text-white" />
                </div>
              )}
              
              <div className="w-16 h-16 rounded-xl bg-zinc-800/50 flex items-center justify-center mx-auto mb-4 text-3xl">
                {itemTypeIcons[item.type] || '📦'}
              </div>
              
              <div className="text-center">
                <h3 className="font-medium text-zinc-100 mb-1">{item.name}</h3>
                <p className="text-xs text-zinc-500 capitalize mb-3">{item.type}</p>
                <p className="text-sm text-zinc-400">{item.description}</p>
              </div>
              
              <Button
                className={`w-full mt-4 ${item.equipped ? 'btn-secondary' : 'btn-primary'}`}
                data-testid={`equip-item-${item.id}`}
              >
                {item.equipped ? 'Unequip' : 'Equip'}
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Shop CTA */}
      <div className="bg-gradient-to-r from-amber-600/20 to-orange-600/20 border border-amber-500/30 rounded-2xl p-6 text-center">
        <Sparkle size={40} className="text-amber-400 mx-auto mb-3" />
        <h3 className="text-lg font-outfit font-semibold text-zinc-100 mb-2">Get More Items</h3>
        <p className="text-zinc-400 mb-4">Visit the shop to discover new decorations and effects.</p>
        <Button className="btn-primary" data-testid="visit-shop-btn">
          Visit Shop
        </Button>
      </div>
    </div>
  );
}
