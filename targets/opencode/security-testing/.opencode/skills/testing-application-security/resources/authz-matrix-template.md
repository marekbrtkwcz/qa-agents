# Role-by-Endpoint Authorization Matrix Template

## Scope & Authorization
- **Target System / Environment:**
- **Authorization Reference:**
- **Synthetic Accounts Used:** `anon`, `userA` (tenant 1), `userB` (tenant 2), `admin`

## Matrix

Bold = expected allow. Every other cell MUST be verified as `401` or `403` at the API layer.

| Endpoint | Method | Anonymous | User A (Owner) | User B (Other User/Tenant) | Admin | Observed | Status |
| --- | --- | :---: | :---: | :---: | :---: | --- | :---: |
| `/api/orders/{userA_id}` | `GET` | 401 | **200** | 403 | **200** | | PASS / FAIL |
| `/api/orders/{userA_id}` | `PATCH` | 401 | **200** | 403 | **200** | | PASS / FAIL |
| `/api/orders/{userA_id}` | `DELETE` | 401 | 403 | 403 | **204** | | PASS / FAIL |
| `/api/admin/users` | `GET` | 401 | 403 | 403 | **200** | | PASS / FAIL |

## Findings Summary
- **IDOR / BOLA:**
- **Vertical Escalation (BFLA):**
- **Mass Assignment:**
- **Data / Error Leakage:**
