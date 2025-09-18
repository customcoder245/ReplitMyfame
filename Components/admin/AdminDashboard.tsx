import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, RefreshControl } from 'react-native';

interface PendingAd {
  id: number;
  title: string;
  description: string;
  price: number;
  contactInfo: string;
  categoryId: number;
  userId: number;
  status: string;
  createdAt: string;
  mediaUrls?: string;
}

export default function AdminDashboard() {
  const [pendingAds, setPendingAds] = useState<PendingAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPendingAds = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/admin/ads/pending', {
        credentials: 'include',
      });
      
      if (response.ok) {
        const ads = await response.json();
        setPendingAds(ads);
      } else {
        console.error('Failed to fetch pending ads');
        Alert.alert('Error', 'Failed to fetch pending ads');
      }
    } catch (error) {
      console.error('Error fetching pending ads:', error);
      Alert.alert('Error', 'Failed to fetch pending ads');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleApprove = async (adId: number) => {
    try {
      const response = await fetch(`http://localhost:3001/api/admin/ads/${adId}/approve`, {
        method: 'POST',
        credentials: 'include',
      });

      if (response.ok) {
        Alert.alert('Success', 'Ad approved successfully');
        fetchPendingAds(); // Refresh list
      } else {
        Alert.alert('Error', 'Failed to approve ad');
      }
    } catch (error) {
      console.error('Error approving ad:', error);
      Alert.alert('Error', 'Failed to approve ad');
    }
  };

  const handleReject = async (adId: number) => {
    try {
      const response = await fetch(`http://localhost:3001/api/admin/ads/${adId}/reject`, {
        method: 'POST',
        credentials: 'include',
      });

      if (response.ok) {
        Alert.alert('Success', 'Ad rejected successfully');
        fetchPendingAds(); // Refresh list
      } else {
        Alert.alert('Error', 'Failed to reject ad');
      }
    } catch (error) {
      console.error('Error rejecting ad:', error);
      Alert.alert('Error', 'Failed to reject ad');
    }
  };

  useEffect(() => {
    fetchPendingAds();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPendingAds();
  };

  const renderAdItem = ({ item }: { item: PendingAd }) => (
    <View style={styles.adItem}>
      <Text style={styles.adTitle}>{item.title}</Text>
      <Text style={styles.adDescription} numberOfLines={2}>
        {item.description}
      </Text>
      <Text style={styles.adPrice}>${item.price}</Text>
      <Text style={styles.adContact}>Contact: {item.contactInfo}</Text>
      <Text style={styles.adDate}>
        Created: {new Date(item.createdAt).toLocaleDateString()}
      </Text>
      
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.button, styles.approveButton]}
          onPress={() => handleApprove(item.id)}
        >
          <Text style={styles.buttonText}>Approve</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.rejectButton]}
          onPress={() => handleReject(item.id)}
        >
          <Text style={styles.buttonText}>Reject</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Admin Dashboard - Pending Ads</Text>
      
      {loading ? (
        <Text style={styles.loadingText}>Loading pending ads...</Text>
      ) : (
        <FlatList
          data={pendingAds}
          renderItem={renderAdItem}
          keyExtractor={(item) => item.id.toString()}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No pending ads to review</Text>
          }
          contentContainerStyle={styles.listContainer}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: '#333',
  },
  loadingText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginTop: 50,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginTop: 50,
  },
  listContainer: {
    paddingBottom: 20,
  },
  adItem: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  adTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  adDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 20,
  },
  adPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 4,
  },
  adContact: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  adDate: {
    fontSize: 12,
    color: '#999',
    marginBottom: 16,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 6,
    marginHorizontal: 4,
  },
  approveButton: {
    backgroundColor: '#4CAF50',
  },
  rejectButton: {
    backgroundColor: '#f44336',
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 14,
  },
});