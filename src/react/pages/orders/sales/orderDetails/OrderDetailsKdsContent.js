import React from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native'
import Icon from 'react-native-vector-icons/MaterialIcons'
import {translateOrderText} from '../../../../utils/orderDetailsPresentation'
import { InlineLoadingText } from './InlineLoadingText'
import OrderTotalCard from './OrderTotalCard'

/**
 * Body of the SALE order details (KDS / mobile layout). Purchases use PurchaseOrderDetailsContent.
 */
export default function OrderDetailsKdsContent({
  localStyles,
  ppcColors,
  mobileOrderBottomSpacing,
  isPosSelfServiceOperationMode,
  shouldShowOrderPartyDetails,
  item,
  orderParam,
  orderCustomerName,
  orderCustomerPhone,
  localOrderCustomerDocument,
  orderCustomerDocumentLabel,
  canEditItems,
  openCustomerModal,
  customerLinkingId,
  openAddressModal,
  shouldShowOrderAddress,
  observationEditing,
  observationDraft,
  setObservationDraft,
  handleStartObservationEdit,
  handleCancelObservationEdit,
  handleSaveObservation,
  observationSaving,
  baseOrderObservationText,
  compactOrderSummary,
  renderItemsTab,
  addressSaveLoading,
  addressSelectingId,
  shouldShowInlineOrderTotal,
  orderAddressPrimary,
  orderAddressSecondary,
  selectedOrderClientIri,
  showBaseOrderObservationCard,
}) {
  return (
<ScrollView
  contentContainerStyle={[
    localStyles.mobileOrderScrollContent,
    { paddingBottom: mobileOrderBottomSpacing },
  ]}
  showsVerticalScrollIndicator={false}
>
  <View style={localStyles.mobileOrderLayout}>
  {!isPosSelfServiceOperationMode && shouldShowOrderPartyDetails && (
    <View style={localStyles.mobileInfoCard}>
      <View style={localStyles.mobileInfoHeader}>
        <View style={localStyles.mobileInfoIconWrap}>
          <Icon name="person" size={16} color={ppcColors.accentInfo} />
        </View>
        <View style={localStyles.mobileInfoTextWrap}>
          <Text style={localStyles.mobileInfoLabel}>{translateOrderText('label', 'customer', 'Cliente')}</Text>
          <Text style={localStyles.mobileInfoTitle}>
            {orderCustomerName || translateOrderText('message', 'customerNotIdentified', 'Cliente não identificado')}
          </Text>
          {!!orderCustomerPhone && (
            <Text style={localStyles.mobileInfoSubtitle}>{orderCustomerPhone}</Text>
          )}
          {!!localOrderCustomerDocument && (
            <Text style={localStyles.mobileInfoSubtitle}>
              {orderCustomerDocumentLabel}: {localOrderCustomerDocument}
            </Text>
          )}
        </View>
      </View>

      {canEditItems && (
        <View style={localStyles.inlineActionRow}>
          <TouchableOpacity
            onPress={openCustomerModal}
            disabled={!!customerLinkingId}
            style={[
              localStyles.inlineActionButton,
              localStyles.inlineActionButtonPrimary,
              !!customerLinkingId &&
                localStyles.inlineActionButtonDisabled,
            ]}
          >
            <Icon name="search" size={15} color={ppcColors.accentInfo} />
            <Text style={localStyles.inlineActionButtonText}>
              {orderCustomerName ? 'Trocar cliente' : 'Vincular cliente'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {shouldShowOrderAddress && (
        <View style={localStyles.mobileAddressCard}>
          <Icon name="place" size={15} color={ppcColors.accentInfo} />
          <View style={localStyles.mobileAddressTextWrap}>
            <Text style={localStyles.mobileAddressPrimary}>
              {orderAddressPrimary || global.t?.t('orders', 'message', 'addressNotInformed')}
            </Text>
            {!!orderAddressSecondary && (
              <Text style={localStyles.mobileAddressSecondary}>{orderAddressSecondary}</Text>
            )}
          </View>
        </View>
      )}

      {shouldShowOrderAddress && canEditItems && (
        <View style={localStyles.inlineActionRow}>
          <TouchableOpacity
            onPress={openAddressModal}
            disabled={addressSaveLoading || !!addressSelectingId}
            style={[
              localStyles.inlineActionButton,
              localStyles.inlineActionButtonPrimary,
              (addressSaveLoading || !!addressSelectingId) &&
                localStyles.inlineActionButtonDisabled,
            ]}
          >
            <Icon
              name={selectedOrderClientIri ? 'place' : 'add-location'}
              size={15}
              color={ppcColors.accentInfo}
            />
            <Text style={localStyles.inlineActionButtonText}>
              {selectedOrderClientIri
                    ? (global.t?.t('orders', 'button', 'chooseAddress') || 'Escolher endereço')
                    : (global.t?.t('orders', 'button', 'newAddress') || 'Novo endereço')}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {showBaseOrderObservationCard && (
        <View style={localStyles.mobileNoteCard}>
          <View style={localStyles.mobileNoteHeader}>
            <Icon name="info" size={14} color={ppcColors.accent} />
            <Text style={localStyles.mobileNoteLabel}>{global.t?.t('orders', 'label', 'customerObservation')}</Text>
          </View>
          {observationEditing ? (
            <>
              <TextInput
                value={observationDraft}
                onChangeText={setObservationDraft}
                editable={!observationSaving}
                multiline
                numberOfLines={3}
                placeholder={global.t?.t('orders', 'label', 'customerObservation')}
                placeholderTextColor={ppcColors.textSecondary}
                style={[
                  localStyles.assignmentFormInput,
                  {minHeight: 96, textAlignVertical: 'top', marginBottom: 8},
                ]}
              />

              <View style={localStyles.inlineActionRow}>
                <TouchableOpacity
                  onPress={handleCancelObservationEdit}
                  disabled={observationSaving}
                  style={[
                    localStyles.inlineActionButton,
                    observationSaving && localStyles.inlineActionButtonDisabled,
                  ]}
                >
                  <Icon name="close" size={15} color={ppcColors.textSecondary} />
                  <Text style={[localStyles.inlineActionButtonText, {color: ppcColors.textSecondary}]}>
                    {global.t?.t('orders', 'button', 'close') || 'Cancelar'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSaveObservation}
                  disabled={observationSaving}
                  style={[
                    localStyles.inlineActionButton,
                    localStyles.inlineActionButtonPrimary,
                    observationSaving && localStyles.inlineActionButtonDisabled,
                  ]}
                >
                  {observationSaving ? (
                    <InlineLoadingText color={ppcColors.accentInfo}>Salvando...</InlineLoadingText>
                  ) : (
                    <>
                      <Icon name="check" size={15} color={ppcColors.accentInfo} />
                      <Text style={localStyles.inlineActionButtonText}>
                        {global.t?.t('orders', 'button', 'save') || 'Salvar'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </>
          ) : !!baseOrderObservationText ? (
            <>
              <Text style={localStyles.mobileNoteText}>{baseOrderObservationText}</Text>
              {canEditItems && (
                <View style={[localStyles.inlineActionRow, {marginTop: 8}]}>
                  <TouchableOpacity
                    onPress={handleStartObservationEdit}
                    style={[
                      localStyles.inlineActionButton,
                      localStyles.inlineActionButtonPrimary,
                    ]}
                  >
                    <Icon name="edit" size={15} color={ppcColors.accentInfo} />
                    <Text style={localStyles.inlineActionButtonText}>
                      {global.t?.t('orders', 'button', 'edit') || 'Editar'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          ) : canEditItems ? (
            <View style={localStyles.inlineActionRow}>
              <TouchableOpacity
                onPress={handleStartObservationEdit}
                style={[
                  localStyles.inlineActionButton,
                  localStyles.inlineActionButtonPrimary,
                ]}
              >
                <Icon name="add-comment" size={15} color={ppcColors.accentInfo} />
                <Text style={localStyles.inlineActionButtonText}>
                  {global.t?.t('orders', 'button', 'addObservation') || 'Adicionar observacao'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      )}
    </View>
  )}

  {shouldShowInlineOrderTotal && (
    <OrderTotalCard
      localStyles={localStyles}
      ppcColors={ppcColors}
      value={compactOrderSummary.totalValue}
      accessibilityLabel={compactOrderSummary.accessibilityLabel}
    />
  )}

  <View style={localStyles.mobileInfoCard}>
    {renderItemsTab('main')}
  </View>
  </View>
</ScrollView>
  )
}
