using System;

namespace HashSystem.Models
{
    /// <summary>
    /// Лог одной операции хеширования
    /// </summary>
    public class HashLog
    {
        /// <summary>
        /// Уникальный идентификатор операции
        /// </summary>
        public string Id { get; set; }

        /// <summary>
        /// Тип операции: ComputeHash, VerifyHash, RegisterUser и т.д.
        /// </summary>
        public string Operation { get; set; }

        /// <summary>
        /// Используемый алгоритм хеширования
        /// </summary>
        public string Algorithm { get; set; }

        /// <summary>
        /// Превью входных данных
        /// </summary>
        public string InputPreview { get; set; }

        /// <summary>
        /// Полученный хеш-результат
        /// </summary>
        public string ResultHash { get; set; }

        /// <summary>
        /// Успешно ли выполнена операция
        /// </summary>
        public bool Success { get; set; }

        /// <summary>
        /// Время выполнения операции
        /// </summary>
        public DateTime Timestamp { get; set; }

        /// <summary>
        /// Текст ошибки, если операция провалилась
        /// </summary>
        public string ErrorMessage { get; set; }

        /// <summary>
        /// Создаёт новый лог с текущим временем
        /// </summary>
        /// <param name="id">Уникальный ID операции</param>
        /// <param name="operation">Тип операции</param>
        /// <param name="algorithm">Алгоритм хеширования</param>
        /// <param name="inputPreview">Превью входных данных</param>
        public HashLog(string id, string operation,
                       string algorithm, string inputPreview)
        {
            Id = id;
            Operation = operation;
            Algorithm = algorithm;
            InputPreview = inputPreview;
            Timestamp = DateTime.Now;
        }

        /// <summary>
        /// Красиво выводит лог в консоль
        /// </summary>
        /// <returns>Строка с временем, операцией, алгоритмом и статусом</returns>
        public override string ToString()
        {
            return $"[{Timestamp:HH:mm:ss}] {Operation} ({Algorithm}) " +
                   $"— {(Success ? "OK" : "FAIL")}: {ErrorMessage ?? ResultHash}";
        }
    }
}