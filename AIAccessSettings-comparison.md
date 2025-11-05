# AIAccessSettings.tsx Comparison

## Key Differences Between aim-for-success-ai and enps-ai

### 1. **Imports & Dependencies**

**aim-for-success-ai:**
- Uses `useAuth` from `@/contexts/AuthContext`
- Uses `axios` directly for API calls
- Uses `toast` from `@/components/ui/use-toast`
- Imports `Brain` icon (unused)

**enps-ai:**
- Uses `apiService` from `@/services/api` (abstracted API layer)
- Uses `toast` from `sonner` (different toast library)
- No auth context dependency

### 2. **Interface Differences**

**aim-for-success-ai:**
```typescript
interface AIAccessPermission {
  id: string;
  service: string;
  userId: string;
  userName: string;
  userEmail: string;
  grantedBy: string;  // ✅ Has this
  grantedAt: string;  // ✅ Has this
}
```

**enps-ai:**
```typescript
interface AIAccessPermission {
  id: string;
  service: string;
  userId: string;
  userName: string;
  userEmail: string;
  // ❌ Missing grantedBy
  // ❌ Missing grantedAt
}
```

### 3. **AI Services**

**aim-for-success-ai:**
- `write-strategic-pillar` (Map icon, blue)
- `write-okr` (Target icon, green)
- `vortexo-coach` (MessageSquare icon, purple)
- `ai-insights` (BarChart3 icon, orange)

**enps-ai:**
- `sentiment-analysis` (MessageSquare icon, blue)
- `ai-insights` (BarChart3 icon, purple)
- `predictive-analytics` (Target icon, green)
- `vortexo-coach` (Bot icon, indigo)

### 4. **User Fetching**

**aim-for-success-ai:**
```typescript
const { data: allUsers = [], refetch: refetchUsers } = useQuery({
  queryKey: ['users'],
  queryFn: async () => (await axios.get('/api/users', { headers: getAuthHeaders() })).data,
  enabled: !!accessToken,
});
```

**enps-ai:**
```typescript
const { data: users = [], isLoading: isLoadingUsers } = useQuery({
  queryKey: ["organization-users"],
  queryFn: () => apiService.getOrganizationUsers(),
});
```

**Differences:**
- Different endpoint (`/api/users` vs `/api/organization/users`)
- enps-ai has `isLoadingUsers` state
- enps-ai doesn't use `enabled` condition

### 5. **Permissions Fetching**

**aim-for-success-ai:**
```typescript
const { data: currentPermissions = [], refetch: refetchPermissions } = useQuery({
  queryKey: ['ai-access-permissions'],
  queryFn: async () => {
    const response = await axios.get('/api/ai-access-permissions', {
      headers: getAuthHeaders()
    });
    return response.data;
  },
  enabled: !!accessToken,
});
```

**enps-ai:**
```typescript
const { data: currentPermissions = [], refetch: refetchPermissions } = useQuery({
  queryKey: ["ai-access-permissions"],
  queryFn: () => apiService.getAIAccessPermissions(),
});
```

**Differences:**
- Same endpoint, but enps-ai uses abstracted API service
- aim-for-success-ai uses `enabled: !!accessToken`

### 6. **Permission Mapping**

**aim-for-success-ai:**
```typescript
const mappedPermissions = currentPermissions.map(permission => ({
  id: permission.id,
  service: permission.service_id,
  userId: permission.user_id,
  userName: permission.user_name,
  userEmail: permission.user_email,
  grantedBy: permission.granted_by,      // ✅ Includes
  grantedAt: permission.created_at       // ✅ Includes
}));
```

**enps-ai:**
```typescript
const mappedPermissions = currentPermissions.map((permission: any) => ({
  id: permission.id || `${permission.service_id}-${permission.user_id}`,
  service: permission.service_id,
  userId: permission.user_id,
  userName: permission.user_name || permission.userName || 'Unknown',
  userEmail: permission.user_email || permission.userEmail || '',
  // ❌ Missing grantedBy
  // ❌ Missing grantedAt
}));
```

**Differences:**
- enps-ai has fallback logic for missing fields
- enps-ai generates ID if missing
- aim-for-success-ai preserves `grantedBy` and `grantedAt`

### 7. **addUserToService Function**

**aim-for-success-ai:**
```typescript
const addUserToService = (serviceId: string, userId: string, userName: string, userEmail: string) => {
  const newPermission: AIAccessPermission = {
    id: `${serviceId}-${userId}`,
    service: serviceId,
    userId,
    userName,
    userEmail,
    grantedBy: user?.id || 'unknown',        // ✅ Sets grantedBy
    grantedAt: new Date().toISOString()      // ✅ Sets grantedAt
  };

  setPermissions(prev => {
    const exists = prev.some(p => p.service === serviceId && p.userId === userId);
    if (exists) {
      toast({ title: "...", variant: "destructive" });  // ✅ Toast object
      return prev;
    }
    return [...prev, newPermission];
  });
};
```

**enps-ai:**
```typescript
const addUserToService = (serviceId: string, userId: string, userName: string, userEmail: string) => {
  const exists = permissions.some(p => p.service === serviceId && p.userId === userId);
  if (exists) {
    toast.error(`${userName} already has access...`);  // ✅ Simpler toast
    return;
  }

  const newPermission: AIAccessPermission = {
    id: `${serviceId}-${userId}`,
    service: serviceId,
    userId,
    userName,
    userEmail,
    // ❌ No grantedBy
    // ❌ No grantedAt
  };

  setPermissions(prev => [...prev, newPermission]);
};
```

**Differences:**
- aim-for-success-ai sets `grantedBy` from current user
- aim-for-success-ai sets `grantedAt` timestamp
- Different toast implementations
- Different check-for-duplicate logic placement

### 8. **getAvailableUsers Function**

**aim-for-success-ai:**
```typescript
const getAvailableUsers = (serviceId: string) => {
  const currentUsers = getUsersForService(serviceId);
  const currentUserIds = currentUsers.map(u => u.userId);
  return allUsers.filter(u => !currentUserIds.includes(u.id));
};
```

**enps-ai:**
```typescript
const getAvailableUsers = (serviceId: string) => {
  if (!users || !Array.isArray(users) || users.length === 0) {
    return [];
  }
  
  const currentUsers = getUsersForService(serviceId);
  const currentUserIds = new Set(currentUsers.map(u => u.userId));
  
  const available = users.filter((u: any) => {
    if (!u || !u.id) {
      return false;
    }
    return !currentUserIds.has(u.id);
  });
  
  return available;
};
```

**Differences:**
- enps-ai has defensive checks (array validation, null checks)
- enps-ai uses `Set` for better performance
- enps-ai filters out users without IDs

### 9. **savePermissions Function**

**aim-for-success-ai:**
```typescript
const savePermissions = async () => {
  setIsSaving(true);
  try {
    const formattedPermissions = permissions.map(permission => ({
      userId: permission.userId,
      service: permission.service,
      grantedBy: permission.grantedBy || user?.id  // ✅ Uses stored grantedBy
    }));

    // ✅ Validation
    const invalidPermissions = formattedPermissions.filter(p => !p.userId || !p.service || !p.grantedBy);
    if (invalidPermissions.length > 0) {
      toast({ title: "Validation Error", variant: "destructive" });
      return;
    }

    await axios.put('/api/ai-access-permissions', {
      permissions: formattedPermissions
    }, { headers: getAuthHeaders() });

    toast({ title: "AI Access Permissions Updated", description: "..." });
    refetchPermissions();
  } catch (error: any) {
    toast({ title: "Error", description: error.response?.data?.error || "...", variant: "destructive" });
  } finally {
    setIsSaving(false);
  }
};
```

**enps-ai:**
```typescript
const savePermissions = async () => {
  setIsSaving(true);
  try {
    const permissionsToSave = permissions.map(p => ({
      userId: p.userId,
      service: p.service,
      grantedBy: p.userId,  // ❌ Uses userId instead of actual granter
    }));

    await apiService.updateAIAccessPermissions(permissionsToSave);
    await refetchPermissions();
    toast.success("AI Access Permissions Updated");
  } catch (error: any) {
    toast.error(error?.message || "Failed to update AI access permissions");
  } finally {
    setIsSaving(false);
  }
};
```

**Differences:**
- aim-for-success-ai has validation logic
- aim-for-success-ai preserves `grantedBy` correctly
- enps-ai incorrectly uses `userId` as `grantedBy`
- Different error handling approaches

### 10. **UI Differences**

**Loading States:**
- **enps-ai:** Has `isLoadingUsers` check and shows "Loading users..." message
- **aim-for-success-ai:** No loading state for users

**Button Text:**
- **aim-for-success-ai:** "Select users to add..."
- **enps-ai:** "Select users to add... (${availableUsers.length} available)"

**CommandItem value:**
- **aim-for-success-ai:** `value={user.name}`
- **enps-ai:** `value={uniqueValue}` where `uniqueValue = ${displayName} ${displayEmail}`

**Missing Users Message:**
- **enps-ai:** Has conditional rendering for `isLoadingUsers` and `users.length === 0`
- **aim-for-success-ai:** No such checks

### 11. **Debug Code**

**enps-ai only:**
```typescript
// Debug logging (can be removed later)
if (service.id === 'vortexo-coach') {
  console.log('Vortexo Coach Debug:', {...});
}
```

**aim-for-success-ai:**
- Has console.logs in `useEffect` for permission mapping
- Has console.logs in `savePermissions` for debugging

## Recommendations for enps-ai

1. **Add `grantedBy` and `grantedAt` fields** to the interface and state
2. **Fix `grantedBy` in `savePermissions`** - should use current user ID, not `p.userId`
3. **Add validation** before saving permissions
4. **Remove debug console.logs** or move to conditional debug mode
5. **Consider adding `grantedBy` tracking** when adding users (like aim-for-success-ai does)

