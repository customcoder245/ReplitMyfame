// Ads List Component for browsing approved ads
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';

interface Category {
  id: number;
  name: string;
  description?: string;
}

interface Ad {
  id: number;
  title: string;
  description: string;
  price: string;
  contactInfo: string;
  mediaUrls?: string;
  status: string;
  createdAt: string;
  user: {
    id: number;
    username: string;
    email: string;
  };
  category: {
    id: number;
    name: string;
  };
}

interface AdsListProps {
  onAdPress?: (ad: Ad) => void;
  showUserAds?: boolean; // Show user's own ads instead of public ads
}

const AdsList: React.FC<AdsListProps> = ({ onAdPress, showUserAds = false }) => {
  const [ads, setAds] = useState<Ad[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadAds();
  }, [selectedCategoryId, showUserAds]);

  const loadInitialData = async () => {
    await Promise.all([loadCategories(), loadAds()]);
  };

  const loadCategories = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/categories');
      if (response.ok) {
        const categoriesData = await response.json();
        setCategories([{ id: 0, name: 'All Categories' }, ...categoriesData]);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const loadAds = async () => {
    setLoading(true);
    try {
      let url = showUserAds ? 'http://localhost:3001/api/my-ads' : 'http://localhost:3001/api/ads';
      if (!showUserAds && selectedCategoryId && selectedCategoryId > 0) {
        url += `?categoryId=${selectedCategoryId}`;
      }

      const response = await fetch(url, {
        credentials: 'include',
      });

      if (response.ok) {
        const adsData = await response.json();
        setAds(adsData);
      } else if (response.status === 401 && showUserAds) {
        Alert.alert('Authentication Required', 'Please log in to view your ads');
      } else {
        Alert.alert('Error', 'Failed to load ads');
      }
    } catch (error) {
      console.error('Error fetching ads:', error);
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAds();
  };

  const formatPrice = (price: string) => {
    const numPrice = parseFloat(price);
    return `$${numPrice.toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return '#28a745';
      case 'pending':
        return '#ffc107';
      case 'rejected':
        return '#dc3545';
      case 'expired':
        return '#6c757d';
      default:
        return '#6c757d';
    }
  };

  const renderAdItem = ({ item }: { item: Ad }) => (
    <TouchableOpacity
      style={styles.adCard}
      onPress={() => onAdPress?.(item)}
      activeOpacity={0.7}
    >
      <View style={styles.adHeader}>
        <Text style={styles.adTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.adPrice}>{formatPrice(item.price)}</Text>
      </View>

      <Text style={styles.adDescription} numberOfLines={3}>
        {item.description}
      </Text>

      <View style={styles.adMeta}>
        <Text style={styles.categoryTag}>{item.category.name}</Text>
        {showUserAds && (
          <View style={styles.statusContainer}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: getStatusColor(item.status) },
              ]}
            />
            <Text style={styles.statusText}>
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.adFooter}>
        <Text style={styles.postedBy}>
          Posted by {showUserAds ? 'You' : item.user.username}
        </Text>
        <Text style={styles.postedDate}>{formatDate(item.createdAt)}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateTitle}>
        {showUserAds ? 'No ads created yet' : 'No ads found'}
      </Text>
      <Text style={styles.emptyStateMessage}>
        {showUserAds
          ? 'Create your first ad to get started'
          : selectedCategoryId
          ? 'Try selecting a different category'
          : 'Check back later for new listings'}
      </Text>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Loading ads...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Category Filter - only for public ads */}
      {!showUserAds && categories.length > 0 && (
        <View style={styles.filterSection}>
          <Text style={styles.filterLabel}>Filter by Category:</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={selectedCategoryId || 0}
              onValueChange={(value) =>
                setSelectedCategoryId(value === 0 ? null : value)
              }
              style={styles.picker}
            >
              {categories.map((category) => (
                <Picker.Item
                  key={category.id}
                  label={category.name}
                  value={category.id}
                />
              ))}
            </Picker>
          </View>
        </View>
      )}

      {/* Ads List */}
      <FlatList
        data={ads}
        renderItem={renderAdItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  filterSection: {
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  picker: {
    height: 50,
  },
  listContainer: {
    padding: 15,
  },
  adCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  adHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  adTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 10,
  },
  adPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007bff',
  },
  adDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  adMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryTag: {
    backgroundColor: '#e9ecef',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    color: '#495057',
    fontWeight: '500',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  adFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f1f1',
    paddingTop: 10,
  },
  postedBy: {
    fontSize: 12,
    color: '#666',
  },
  postedDate: {
    fontSize: 12,
    color: '#999',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 8,
  },
  emptyStateMessage: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 30,
  },
});

export default AdsList;