import { useMemo, useRef } from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type HandlerMap = Record<string, (...args: any[]) => any>;

/**
 * Trả về các hàm có tham chiếu cố định suốt vòng đời component nhưng luôn gọi bản mới nhất.
 *
 * Dùng cho handler truyền xuống bảng/danh sách đã `memo`: tab cha tạo lại handler mỗi phím gõ
 * trong form, nếu truyền thẳng thì memo vô dụng và cả bảng vẽ lại. Chỉ dùng cho hàm được gọi
 * trong sự kiện (click, nhập liệu), không dùng cho hàm gọi trong lúc render.
 * Bộ khoá của `handlers` phải cố định giữa các lần render.
 */
export function useStableHandlers<T extends HandlerMap>(handlers: T): T {
  const latest = useRef(handlers);
  latest.current = handlers;

  return useMemo(() => {
    const stable = {} as HandlerMap;
    Object.keys(latest.current).forEach((key) => {
      stable[key] = (...args: unknown[]) => latest.current[key](...args);
    });
    return stable as T;
  }, []);
}
