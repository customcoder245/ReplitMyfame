// Main Ads Screen with tabs for browsing and creating ads
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Modal,
} from 'react-native';
import AdsList from '../../components/ads/AdsList';
import AdCreationForm from '../../components/ads/AdCreationForm';
import AdminDashboard from '../../components/admin/AdminDashboard';

interface User {
  id: number;
  username: string;
  email: string;
  isAdmin: boolean;
  isTrusted: boolean;
}

interface AdsMainScreenProps {
  user: User | null;
  onLogout: () => void;
}

type TabType = 'browse' | 'my-ads' | 'create' | 'admin';

const AdsMainScreen: React.FC<AdsMainScreenProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<TabType>('browse');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleAdCreated = () => {
    setShowCreateModal(false);
    setActiveTab('my-ads'); // Switch to my ads to see the new ad
  };

  const renderTabButton = (tab: TabType, label: string, requiresAuth = false) => {
    const isActive = activeTab === tab;
    const isDisabled = requiresAuth && !user;

    return (
      <TouchableOpacity
        key={tab}
        style={[
          styles.tabButton,
          isActive && styles.activeTabButton,
          isDisabled && styles.disabledTabButton,
        ]}
        onPress={() => !isDisabled && setActiveTab(tab)}
        disabled={isDisabled}
      >
        <Text
          style={[
            styles.tabButtonText,
            isActive && styles.activeTabButtonText,
            isDisabled && styles.disabledTabButtonText,
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'browse':
        return <AdsList showUserAds={false} />;
      case 'my-ads':
        if (!user) {
          return (
            <View style={styles.authRequiredContainer}>
              <Text style={styles.authRequiredTitle}>Authentication Required</Text>
              <Text style={styles.authRequiredMessage}>
                Please log in to view your ads
              </Text>
            </View>
          );
        }
        return <AdsList showUserAds={true} />;
      case 'create':
        if (!user) {
          return (
            <View style={styles.authRequiredContainer}>
              <Text style={styles.authRequiredTitle}>Authentication Required</Text>
              <Text style={styles.authRequiredMessage}>
                Please log in to create ads
              </Text>
            </View>
          );
        }
        return (
          <View style={styles.createContainer}>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => setShowCreateModal(true)}
            >
              <Text style={styles.createButtonText}>+ Create New Ad</Text>
            </TouchableOpacity>
            <Text style={styles.createDescription}>
              Tap the button above to start creating your ad. Your ad will be reviewed
              before being published.
            </Text>
          </View>
        );
      case 'admin':
        if (!user?.isAdmin) {
          return (
            <View style={styles.authRequiredContainer}>
              <Text style={styles.authRequiredTitle}>Admin Access Required</Text>
              <Text style={styles.authRequiredMessage}>
                Only administrators can access this section
              </Text>
            </View>
          );
        }
        return <AdminDashboard />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>MyFame Ads</Text>
        <View style={styles.headerActions}>
          {user ? (
            <View style={styles.userInfo}>
              <Text style={styles.welcomeText}>Hi, {user.username}!</Text>
              <TouchableOpacity onPress={onLogout} style={styles.logoutButton}>
                <Text style={styles.logoutButtonText}>Logout</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.guestText}>Browse ads or login to post</Text>
          )}
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {renderTabButton('browse', 'Browse Ads')}
        {renderTabButton('my-ads', 'My Ads', true)}
        {renderTabButton('create', 'Create Ad', true)}
        {user?.isAdmin && renderTabButton('admin', 'Admin', true)}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {renderContent()}
      </View>

      {/* Create Ad Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setShowCreateModal(false)}
              style={styles.modalCloseButton}
            >
              <Text style={styles.modalCloseButtonText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>Create New Ad</Text>
            <View style={styles.modalHeaderSpacer} />
          </View>
          <AdCreationForm
            onAdCreated={handleAdCreated}
            onCancel={() => setShowCreateModal(false)}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007bff',
    marginBottom: 5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'space-between',
  },
  welcomeText: {
    fontSize: 14,
    color: '#666',
  },
  logoutButton: {
    backgroundColor: '#6c757d',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  guestText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabButton: {
    borderBottomColor: '#007bff',
  },
  disabledTabButton: {
    opacity: 0.5,
  },
  tabButtonText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  activeTabButtonText: {
    color: '#007bff',
    fontWeight: '600',
  },
  disabledTabButtonText: {
    color: '#ccc',
  },
  content: {
    flex: 1,
  },
  authRequiredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  authRequiredTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 10,
  },
  authRequiredMessage: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  createContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  createButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 3.84,
    elevation: 5,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  createDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalCloseButton: {
    paddingVertical: 5,
  },
  modalCloseButtonText: {
    color: '#007bff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalHeaderSpacer: {
    width: 60, // Balance the close button width
  },
});

export default AdsMainScreen;