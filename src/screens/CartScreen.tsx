import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { bridgeApi } from '../services/api';
import { useStore } from '../services/store';

export function CartScreen() {
  const [loading, setLoading] = useState(false);
  const [memberPhone, setMemberPhone] = useState('');
  const [searchingMember, setSearchingMember] = useState(false);

  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    selectedMember,
    setSelectedMember,
    pointsToRedeem,
    setPointsToRedeem,
    getCartTotal,
    getDiscountAmount,
    settings,
  } = useStore();

  const subtotal = getCartTotal();
  const discount = getDiscountAmount();
  const total = Math.max(0, subtotal - discount);

  const searchMember = async () => {
    if (!memberPhone.trim()) return;
    
    setSearchingMember(true);
    try {
      const member = await bridgeApi.searchMember(memberPhone.trim());
      if (member) {
        setSelectedMember(member);
      } else {
        Alert.alert('Not Found', 'No member found with this phone number');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to search member');
    } finally {
      setSearchingMember(false);
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      Alert.alert('Empty Cart', 'Add items to cart first');
      return;
    }

    setLoading(true);
    try {
      const orderItems = cart.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
      }));

      await bridgeApi.createOrder({
        items: orderItems,
        paymentMethod: 'cash',
        memberId: selectedMember?.id,
        pointsRedeemed: pointsToRedeem,
      });

      Alert.alert('Success', 'Order placed! Print jobs queued.', [
        { text: 'OK', onPress: () => clearCart() },
      ]);
    } catch (error: any) {
      const message = error.response?.data?.error || 'Failed to place order';
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  const renderCartItem = ({ item }: { item: typeof cart[0] }) => (
    <View style={styles.cartItem}>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemPrice}>RM {parseFloat(item.price).toFixed(2)}</Text>
      </View>
      <View style={styles.quantityControl}>
        <TouchableOpacity
          style={styles.quantityButton}
          onPress={() => updateCartQuantity(item.id, item.quantity - 1)}
        >
          <Text style={styles.quantityButtonText}>-</Text>
        </TouchableOpacity>
        <Text style={styles.quantity}>{item.quantity}</Text>
        <TouchableOpacity
          style={styles.quantityButton}
          onPress={() => updateCartQuantity(item.id, item.quantity + 1)}
        >
          <Text style={styles.quantityButtonText}>+</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.lineTotal}>
        RM {(parseFloat(item.price) * item.quantity).toFixed(2)}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Cart</Text>
        {cart.length > 0 && (
          <TouchableOpacity onPress={clearCart}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {cart.length === 0 ? (
        <View style={styles.emptyCart}>
          <Text style={styles.emptyText}>Your cart is empty</Text>
        </View>
      ) : (
        <>
          <FlatList
            data={cart}
            renderItem={renderCartItem}
            keyExtractor={(item) => item.id}
            style={styles.cartList}
          />

          <View style={styles.memberSection}>
            <Text style={styles.sectionTitle}>Member Lookup</Text>
            <View style={styles.memberSearch}>
              <TextInput
                style={styles.phoneInput}
                placeholder="Phone number"
                value={memberPhone}
                onChangeText={setMemberPhone}
                keyboardType="phone-pad"
              />
              <TouchableOpacity
                style={styles.searchButton}
                onPress={searchMember}
                disabled={searchingMember}
              >
                {searchingMember ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.searchButtonText}>Search</Text>
                )}
              </TouchableOpacity>
            </View>

            {selectedMember && (
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{selectedMember.name}</Text>
                <Text style={styles.memberPoints}>
                  {selectedMember.points} points available
                </Text>
                <View style={styles.redeemRow}>
                  <Text>Redeem:</Text>
                  <TextInput
                    style={styles.redeemInput}
                    value={String(pointsToRedeem)}
                    onChangeText={(t) => {
                      const pts = parseInt(t) || 0;
                      setPointsToRedeem(Math.min(pts, selectedMember.points));
                    }}
                    keyboardType="numeric"
                  />
                  <Text style={styles.discountText}>
                    = RM {(pointsToRedeem / (settings?.pointsRedeemRate || 50)).toFixed(2)} off
                  </Text>
                </View>
              </View>
            )}
          </View>

          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text>Subtotal</Text>
              <Text>RM {subtotal.toFixed(2)}</Text>
            </View>
            {discount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.discountLabel}>Discount</Text>
                <Text style={styles.discountValue}>-RM {discount.toFixed(2)}</Text>
              </View>
            )}
            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>RM {total.toFixed(2)}</Text>
            </View>

            <TouchableOpacity
              style={[styles.checkoutButton, loading && styles.buttonDisabled]}
              onPress={handleCheckout}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.checkoutText}>Place Order (Cash)</Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FF6B6B',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  clearText: {
    color: '#fff',
    fontSize: 14,
  },
  emptyCart: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
  cartList: {
    flex: 1,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 8,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
  },
  itemPrice: {
    fontSize: 12,
    color: '#666',
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  quantity: {
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 12,
  },
  lineTotal: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  memberSection: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  memberSearch: {
    flexDirection: 'row',
  },
  phoneInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
  },
  searchButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  memberInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f0f9f0',
    borderRadius: 8,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
  },
  memberPoints: {
    color: '#28a745',
    marginTop: 4,
  },
  redeemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  redeemInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    padding: 8,
    width: 80,
    marginHorizontal: 8,
    textAlign: 'center',
  },
  discountText: {
    color: '#28a745',
  },
  summary: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  discountLabel: {
    color: '#28a745',
  },
  discountValue: {
    color: '#28a745',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  checkoutButton: {
    backgroundColor: '#28a745',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  checkoutText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
