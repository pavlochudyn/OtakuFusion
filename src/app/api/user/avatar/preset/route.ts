import { NextRequest, NextResponse } from 'next/server';

import { getUserFromRequest } from '@/lib/auth';

import {
  handleRouteError,
  jsonMessage,
  parseWithSchema,
  readJsonBody,
  unauthorizedResponse,
} from '@/lib/http';
import { prisma } from '@/lib/prisma';
import { resolvePresetAvatarSrc } from '@/shared/constants/preset-avatars';
import { PresetAvatarBodySchema } from '@/shared/schemas/api';

export const runtime = 'nodejs';

export async function PATCH(req: NextRequest) {
  try {
    const currentUser = await getUserFromRequest();
    if (!currentUser) {
      return unauthorizedResponse();
    }

    const json = await readJsonBody(req);
    if (!json.ok) return json.response;

    const parsed = parseWithSchema(PresetAvatarBodySchema, json.data);
    if (!parsed.ok) return parsed.response;

    const avatarSrc = resolvePresetAvatarSrc(parsed.data.presetId);
    if (!avatarSrc) {
      return jsonMessage('Unknown preset avatar.', 400);
    }

    const avatar = avatarSrc;
    await prisma.user.update({
      where: { id: currentUser.id },
      data: { avatar },
    });

    return NextResponse.json(
      { user: { ...currentUser, avatar } },
      { status: 200 }
    );
  } catch (err) {
    return handleRouteError(err, 'Preset avatar error:');
  }
}
