export interface DriverDocumentUploadOperations<Result> {
  getAuthenticatedUserId(): Promise<string | null>;
  upload(): Promise<void>;
  insertMetadata(): Promise<Result>;
  removeUploadedObject(): Promise<void>;
}

export async function uploadDriverDocumentForSession<Result>(
  expectedDriverId: string,
  operations: DriverDocumentUploadOperations<Result>
): Promise<Result> {
  if (!expectedDriverId.trim()) throw new Error("A driver identity is required");
  const assertDriverSession = async () => {
    const authenticatedUserId = await operations.getAuthenticatedUserId();
    if (authenticatedUserId !== expectedDriverId) {
      throw new Error("Driver session changed during document upload");
    }
  };
  let uploadAttempted = false;
  try {
    await assertDriverSession();
    uploadAttempted = true;
    await operations.upload();
    await assertDriverSession();
    return await operations.insertMetadata();
  } catch (error) {
    if (uploadAttempted) {
      try {
        if (await operations.getAuthenticatedUserId() === expectedDriverId) {
          await operations.removeUploadedObject();
        }
      } catch {
        // Keep the original error; cleanup is best-effort.
      }
    }
    throw error;
  }
}
