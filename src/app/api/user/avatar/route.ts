import { NextRequest, NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';

import { v2 as cloudinary } from 'cloudinary';
import { env } from '@/lib/env';
import {
  handleRouteError,
  jsonMessage,
  unauthorizedResponse,
} from '@/lib/http';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getUserFromRequest();
    if (!currentUser) {
      return unauthorizedResponse();
    }
    const limit = 10 * 1024 * 1024;
    const length = Number(req.headers.get('content-length'));
    if (!Number.isSafeInteger(length) || length <= 0)
      return jsonMessage('Length required.', 411);
    if (length > limit + 65536) return jsonMessage('File too large', 413);
    const formData = await req.formData();
    const file = formData.get('avatar');

    if (!file || !(file instanceof File)) {
      return jsonMessage('No file provided.', 400);
    }
    if (file.size > limit) return jsonMessage('File too large', 413);
    const ALLOWED_TYPES = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];
    const type = file.type?.toLowerCase();
    if (!type || !ALLOWED_TYPES.includes(type)) {
      return jsonMessage('Invalid file type. Use JPEG, PNG, WebP or GIF.', 400);
    }

    interface CloudinaryUploadResult {
      secure_url: string;
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const signatures: Record<string, string> = {
      'image/jpeg': 'ffd8ff',
      'image/png': '89504e470d0a1a0a',
      'image/webp': '52494646',
      'image/gif': '47494638',
    };
    if (
      !buffer.subarray(0, 8).toString('hex').startsWith(signatures[type]) ||
      (type === 'image/webp' && buffer.toString('ascii', 8, 12) !== 'WEBP')
    )
      return jsonMessage('Invalid image.', 400);
    const uploadResult = await new Promise<CloudinaryUploadResult>(
      (resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              folder: 'avatars',
              public_id: `avatar_${currentUser._id}_${Date.now()}`,
              resource_type: 'image',
            },
            (error, result) => {
              if (error) reject(error);
              else if (result?.secure_url)
                resolve(result as CloudinaryUploadResult);
              else reject(new Error('Upload failed'));
            }
          )
          .end(buffer);
      }
    );
    const avatarUrl = uploadResult.secure_url;
    const avatar = avatarUrl;
    await prisma.user.update({
      where: { id: currentUser.id },
      data: { avatar },
    });

    return NextResponse.json(
      { user: { ...currentUser, avatar } },
      { status: 200 }
    );
  } catch (err) {
    return handleRouteError(err, 'Avatar upload error:');
  }
}
