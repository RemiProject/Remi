-- Preserve shared food photos. Receipt images are private to the uploader.
CREATE POLICY receipt_image_owner ON "Image" AS RESTRICTIVE TO kitchen_runtime
  USING (type::text <> 'RECEIPT' OR "uploadedByUserId"::text=current_setting('app.user_id',true))
  WITH CHECK (type::text <> 'RECEIPT' OR "uploadedByUserId"::text=current_setting('app.user_id',true));
CREATE POLICY receipt_erase_read ON "Image" FOR SELECT TO kitchen_runtime USING (
  type::text='RECEIPT' AND current_setting('app.account_erasure',true)='true'
    AND "uploadedByUserId"::text=current_setting('app.user_id',true)
);
CREATE POLICY receipt_erase_delete ON "Image" FOR DELETE TO kitchen_runtime USING (
  type::text='RECEIPT' AND current_setting('app.account_erasure',true)='true'
    AND "uploadedByUserId"::text=current_setting('app.user_id',true)
);
