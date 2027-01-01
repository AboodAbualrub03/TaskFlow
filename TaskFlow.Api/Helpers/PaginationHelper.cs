using Microsoft.EntityFrameworkCore;
using TaskFlow.Api.DTOs.Common;

namespace TaskFlow.Api.Helpers
{
    public static class PaginationHelper
    {
        public static async Task<PagedResponseDto<T>> ToPagedResponseAsync<T>(
            this IQueryable<T> query,
            PaginationRequestDto request,
            CancellationToken cancellationToken = default)
        {
            if (request.PageNumber < 1)
            {
                throw new ArgumentException(
                    "Page number must be greater than zero.");
            }

            if (request.PageSize < 1 || request.PageSize > 100)
            {
                throw new ArgumentException(
                    "Page size must be between 1 and 100.");
            }

            var totalCount = await query.CountAsync(cancellationToken);

            var skip = ((long)request.PageNumber - 1) * request.PageSize;

            var items = new List<T>();

            if (skip < totalCount)
            {
                items = await query
                    .Skip((int)skip)
                    .Take(request.PageSize)
                    .ToListAsync(cancellationToken);
            }

            return new PagedResponseDto<T>
            {
                Items = items,
                PageNumber = request.PageNumber,
                PageSize = request.PageSize,
                TotalCount = totalCount
            };
        }
    }
}