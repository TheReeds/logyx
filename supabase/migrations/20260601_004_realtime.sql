-- Habilitar Realtime en tablas que requieren notificaciones en tiempo real

ALTER PUBLICATION supabase_realtime ADD TABLE shipment_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE shipment_offers;
ALTER PUBLICATION supabase_realtime ADD TABLE shipments;
