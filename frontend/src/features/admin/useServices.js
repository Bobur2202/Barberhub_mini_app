import { useState, useCallback, useEffect } from 'react';
import { tgConfirm } from '../../utils/tgDialogs';

export function useServices({ barberProfile, updateProfileData, t }) {
  const [servicesList, setServicesList] = useState(() => barberProfile?.services || []);

  useEffect(() => {
    if (Array.isArray(barberProfile?.services)) {
      setServicesList(barberProfile.services);
    }
  }, [barberProfile?.id, barberProfile?.services]);

  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [formServiceName, setFormServiceName] = useState('');
  const [formServicePrice, setFormServicePrice] = useState('');
  const [formServiceDuration, setFormServiceDuration] = useState('40 daq');
  const [formIsPromo, setFormIsPromo] = useState(false);
  const [formOldPrice, setFormOldPrice] = useState('');
  const [formPromoBadge, setFormPromoBadge] = useState('Talabalar uchun');

  const [showSalonPhotoModal, setShowSalonPhotoModal] = useState(false);
  const [tempSalonPhotoUrl, setTempSalonPhotoUrl] = useState('');

  const handleOpenAddService = useCallback(() => {
    setEditingServiceId(null);
    setFormServiceName('');
    setFormServicePrice('');
    setFormServiceDuration('40 daq');
    setFormIsPromo(false);
    setFormOldPrice('');
    setFormPromoBadge('Talabalar uchun');
    setShowServiceModal(true);
  }, []);

  const handleOpenEditService = useCallback((service) => {
    setEditingServiceId(service.id);
    setFormServiceName(service.name);
    setFormServicePrice(String(service.price));
    setFormServiceDuration(service.duration);
    setFormIsPromo(service.isPromo || false);
    setFormOldPrice(service.oldPrice ? String(service.oldPrice) : '');
    setFormPromoBadge(service.promoBadge || 'Aksiya');
    setShowServiceModal(true);
  }, []);

  const handleSaveService = useCallback(
    (e) => {
      e.preventDefault();
      if (!formServiceName || !formServicePrice) return;

      const numericPrice = parseInt(formServicePrice, 10) || 50000;
      const numericOldPrice = formIsPromo && formOldPrice ? parseInt(formOldPrice, 10) : null;

      if (editingServiceId) {
        setServicesList((prev) =>
          prev.map((srv) =>
            srv.id === editingServiceId
              ? {
                  ...srv,
                  name: formServiceName,
                  price: numericPrice,
                  oldPrice: numericOldPrice,
                  duration: formServiceDuration,
                  isPromo: formIsPromo,
                  promoBadge: formIsPromo ? formPromoBadge : null,
                }
              : srv
          )
        );
      } else {
        setServicesList((prev) => [
          ...prev,
          {
            id: `srv-${Date.now()}`,
            name: formServiceName,
            price: numericPrice,
            oldPrice: numericOldPrice,
            duration: formServiceDuration,
            isPromo: formIsPromo,
            promoBadge: formIsPromo ? formPromoBadge : null,
          },
        ]);
      }
      setShowServiceModal(false);
    },
    [
      editingServiceId,
      formIsPromo,
      formOldPrice,
      formPromoBadge,
      formServiceDuration,
      formServiceName,
      formServicePrice,
    ]
  );

  const handleDeleteService = useCallback((id) => {
    setServicesList((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleAddSalonPhoto = useCallback(
    (e) => {
      e.preventDefault();
      if (!tempSalonPhotoUrl) return;
      const currentPhotos = barberProfile.salonPhotos || [];
      updateProfileData({ salonPhotos: [tempSalonPhotoUrl, ...currentPhotos] });
      setTempSalonPhotoUrl('');
      setShowSalonPhotoModal(false);
    },
    [barberProfile.salonPhotos, tempSalonPhotoUrl, updateProfileData]
  );

  const handleDeleteSalonPhoto = useCallback(
    async (photoIndex) => {
      if (await tgConfirm(t.delete_photo_confirm || "Ushbu rasmni o'chirmoqchimisiz?")) {
        const currentPhotos = barberProfile.salonPhotos || [];
        updateProfileData({ salonPhotos: currentPhotos.filter((_, i) => i !== photoIndex) });
      }
    },
    [barberProfile.salonPhotos, t.delete_photo_confirm, updateProfileData]
  );

  return {
    servicesList,
    showServiceModal,
    setShowServiceModal,
    editingServiceId,
    formServiceName,
    setFormServiceName,
    formServicePrice,
    setFormServicePrice,
    formServiceDuration,
    setFormServiceDuration,
    formIsPromo,
    setFormIsPromo,
    formOldPrice,
    setFormOldPrice,
    formPromoBadge,
    setFormPromoBadge,
    handleOpenAddService,
    handleOpenEditService,
    handleSaveService,
    handleDeleteService,
    showSalonPhotoModal,
    setShowSalonPhotoModal,
    tempSalonPhotoUrl,
    setTempSalonPhotoUrl,
    handleAddSalonPhoto,
    handleDeleteSalonPhoto,
  };
}
