import { supabase } from "@/integrations/supabase/client";

export interface UploadResult {
  path: string;
  url: string;
}

export const storageService = {
  /**
   * Upload a triage report (JSON or PDF)
   */
  async uploadTriageReport(
    sessionId: string,
    content: object | Blob,
    fileType: 'json' | 'pdf' = 'json'
  ): Promise<{ success: boolean; data?: UploadResult; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User must be authenticated to upload reports');
      }

      const fileName = `${user.id}/${sessionId}.${fileType}`;
      let fileContent: Blob;

      if (fileType === 'json') {
        fileContent = new Blob([JSON.stringify(content, null, 2)], {
          type: 'application/json',
        });
      } else {
        fileContent = content as Blob;
      }

      const { data, error } = await supabase.storage
        .from('triage-reports')
        .upload(fileName, fileContent, {
          contentType: fileType === 'json' ? 'application/json' : 'application/pdf',
          upsert: true,
        });

      if (error) throw error;

      // Get the public URL
      const { data: urlData } = supabase.storage
        .from('triage-reports')
        .getPublicUrl(data.path);

      return {
        success: true,
        data: {
          path: data.path,
          url: urlData.publicUrl,
        },
      };
    } catch (error) {
      console.error('[StorageService] Upload report error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to upload report',
      };
    }
  },

  /**
   * Get a signed URL for a triage report
   */
  async getTriageReportUrl(path: string, expiresIn: number = 3600): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      const { data, error } = await supabase.storage
        .from('triage-reports')
        .createSignedUrl(path, expiresIn);

      if (error) throw error;

      return {
        success: true,
        url: data.signedUrl,
      };
    } catch (error) {
      console.error('[StorageService] Get URL error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get report URL',
      };
    }
  },

  /**
   * List all triage reports for the current user
   */
  async listTriageReports(): Promise<{ success: boolean; data?: string[]; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User must be authenticated');
      }

      const { data, error } = await supabase.storage
        .from('triage-reports')
        .list(user.id);

      if (error) throw error;

      return {
        success: true,
        data: data.map(file => `${user.id}/${file.name}`),
      };
    } catch (error) {
      console.error('[StorageService] List reports error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list reports',
      };
    }
  },

  /**
   * Delete a triage report
   */
  async deleteTriageReport(path: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.storage
        .from('triage-reports')
        .remove([path]);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('[StorageService] Delete report error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete report',
      };
    }
  },

  /**
   * Download a triage report
   */
  async downloadTriageReport(path: string): Promise<{ success: boolean; data?: Blob; error?: string }> {
    try {
      const { data, error } = await supabase.storage
        .from('triage-reports')
        .download(path);

      if (error) throw error;

      return {
        success: true,
        data,
      };
    } catch (error) {
      console.error('[StorageService] Download report error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to download report',
      };
    }
  },
};
